#!/usr/bin/env bash
set -euo pipefail

# 在 `npx expo prebuild` 生成 android/ 之后运行，统一 warm-android-cache.yml 与 release.yml
# 的 Gradle 参数，确保本地 build cache 任务 key 完全一致，预热缓存可被发布构建直接命中。

GRADLE_PROPERTIES="android/gradle.properties"
APP_GRADLE="android/app/build.gradle"

set_prop() {
  local key="$1"
  local value="$2"

  if grep -q "^${key}=" "$GRADLE_PROPERTIES"; then
    sed -i "s#^${key}=.*#${key}=${value}#" "$GRADLE_PROPERTIES"
  else
    printf '\n%s=%s\n' "$key" "$value" >> "$GRADLE_PROPERTIES"
  fi
}

# 1. 给 Gradle daemon 足够堆内存
set_prop org.gradle.jvmargs '-Xmx4g -XX:MaxMetaspaceSize=1g -Dfile.encoding=UTF-8'

# 2. 启用并行与本地 build cache（配合 setup-gradle 缓存复用任务输出）
set_prop org.gradle.parallel true
set_prop org.gradle.caching true

# 图片资源已在本地通过脚本预压缩优化，关闭 release PNG crunching 以加速构建
set_prop android.enablePngCrunchInReleaseBuilds false

# 仅打包 arm64-v8a（覆盖绝大多数现代安卓真机），APK 体积可从 ~72MB 降至 ~38MB，
# 并显著缩短 CI 编译与国内更新下载时间
set_prop reactNativeArchitectures arm64-v8a

# 3. 质量门禁由 ci.yml（typecheck + jest）负责，发布构建跳过 lintVitalRelease
cat >> "$APP_GRADLE" <<'GRADLE_EOF'

android {
    lint {
        checkReleaseBuilds = false
    }
}
GRADLE_EOF

echo "Gradle 构建参数已应用："
grep -nE '^(org.gradle.(jvmargs|parallel|caching)|android.enablePngCrunchInReleaseBuilds)=' "$GRADLE_PROPERTIES"
grep -n -A5 'checkReleaseBuilds' "$APP_GRADLE"
