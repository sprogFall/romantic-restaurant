# 浪漫餐厅 · 海畔小馆 (Romantic Harbor)

基于 **Expo SDK 52 + React Native 0.76 + TypeScript + Zustand + Reanimated + Gesture Handler** 实现的二合（Merge-2）+ 餐厅翻新休闲小游戏，技术栈与 CI 云端打包方式对齐 [family-piggy](https://github.com/sprogFall/family-piggy)。

## 已实现功能
- **7×9 海蓝棋盘二合玩法**：UI 线程拖拽合并/交换/位移、可合并微光提示、尘网锁定格解锁合成、生成与合并弹跳动画；
- **4 条完整原创合成链 + 货币链**：
  - 咖啡茶饮（Lv.1–8）+ 复古咖啡机生成器
  - 烘焙甜点（Lv.1–8）+ 红色烘焙菜篮生成器
  - 海滨泳圈（Lv.1–6）+ 海滨度假手提袋生成器
  - 贝壳珍藏（Lv.1–5）、金币（Lv.1–2）、宝石（Lv.1–2）
- **顾客订单与阶段目标**：三位原创顾客订单栏、棋盘绿勾匹配提示、阶段金币满额送宝石+体力；
- **体力、冷却与 ×2 倍率**：离线自动恢复体力（每 90 秒 +1）、生成器冷却倒计时与宝石加速、×2 双倍消耗产出更高等级道具；
- **海畔储物箱 & 餐厅翻新**：储物箱存取/扩容；8 项海畔露台翻新任务，完成后场景从改造前平滑过渡至焕新后的黄金时刻海景露台；
- **音效、震动与本地存档**：Python 合成的 6 组轻音效 + `expo-haptics` 触觉反馈 + `AsyncStorage` 自动持久化。

## 本地开发与验证
```bash
npm install --legacy-peer-deps
npm run web        # 浏览器竖屏预览试玩
npm run typecheck  # TypeScript 类型检查
npm test           # 运行全部单元测试
```

## 云端打包 Android APK（对齐 `family-piggy` 高性能配置）
本仓库内置 `.github/workflows/ci.yml`、`.github/workflows/warm-android-cache.yml`、`.github/workflows/release.yml` 与 `.github/scripts/configure-android-gradle.sh`：
- **固定运行环境**：`ubuntu-24.04` + Node 20 + Temurin JDK 17 + `gradle/actions/setup-gradle@v5`；
- **Gradle 构建调优**：`4GB` 堆内存、并行构建、本地 build cache、关闭 release PNG crunching 与 `lintVitalRelease`、自动将 Gradle 分发包从 `-all.zip` 切换为 `-bin.zip`；
- **缓存预热机制**：依赖或配置变更推入 `main` 时，`warm-android-cache.yml` 自动预热 Gradle 缓存，供后续 `v*` 标签发版直接命中；
- **免解压直装 Release**：`release.yml` 直接将 `.apk` 和 `.apk.sha256` 发布为 GitHub Release 资产（若配置了 `ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` Secrets 则自动正式签名，未配置时也会输出可安装的测试签名 APK）；
- **应用内更新与国内加速**：内置 `expo-file-system` + `expo-intent-launcher` 更新模块（位于设置弹窗内），Android 端打开设置自动检测最新正式 Release，按 `APK-Mirror` → `gh-proxy.com` → GitHub 直连顺序回退下载、校验文件大小后拉起系统安装器。
