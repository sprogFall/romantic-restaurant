import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { toDisplayNotes } from '../game/releaseNotes';
import { getCurrentVersion } from '../services/updateService';
import { useUpdateStore } from '../store/useUpdateStore';

export const UpdateCard: React.FC = () => {
  const status = useUpdateStore((s) => s.status);
  const release = useUpdateStore((s) => s.release);
  const progressPercent = useUpdateStore((s) => s.progressPercent);
  const message = useUpdateStore((s) => s.message);
  const check = useUpdateStore((s) => s.check);
  const download = useUpdateStore((s) => s.download);
  const install = useUpdateStore((s) => s.install);
  const openInstallSettings = useUpdateStore((s) => s.openInstallSettings);
  const ignoreCurrent = useUpdateStore((s) => s.ignoreCurrent);

  useEffect(() => {
    if (Platform.OS === 'android' && status === 'idle') {
      void check();
    }
  }, [check, status]);

  const currentVersion = getCurrentVersion();
  const nextVersion = release?.version ?? '';

  const renderBody = () => {
    if (status === 'checking') {
      return (
        <View style={styles.inline}>
          <ActivityIndicator color="#0284C7" size="small" />
          <Text style={styles.hint}>正在检查新版本…</Text>
        </View>
      );
    }

    if (status === 'downloading') {
      return (
        <View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressBar, { width: `${progressPercent ?? 0}%` }]} />
          </View>
          <Text style={styles.hint}>
            {progressPercent === null
              ? '正在通过国内镜像加速下载…'
              : `正在加速下载 v${nextVersion} · ${progressPercent}%`}
          </Text>
        </View>
      );
    }

    if (status === 'ready') {
      return (
        <View>
          <Text style={styles.hint}>安装包已下载完成，点击即可升级到 v{nextVersion}</Text>
          {message ? <Text style={styles.warning}>{message}</Text> : null}
          <Pressable style={styles.primaryBtn} onPress={() => void install()}>
            <Text style={styles.primaryBtnText}>立即安装</Text>
          </Pressable>
          {message ? (
            <Pressable onPress={() => void openInstallSettings()}>
              <Text style={styles.link}>去允许「安装未知应用」</Text>
            </Pressable>
          ) : null}
        </View>
      );
    }

    if (status === 'available' && release) {
      return (
        <View>
          <Text style={styles.version}>发现新版本 v{nextVersion}（国内镜像加速）</Text>
          <Text style={styles.notes}>{toDisplayNotes(release.notes)}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => void download()}>
            <Text style={styles.primaryBtnText}>立即更新</Text>
          </Pressable>
          <Pressable onPress={() => void ignoreCurrent()}>
            <Text style={styles.link}>忽略此版本</Text>
          </Pressable>
        </View>
      );
    }

    if (status === 'upToDate') {
      return <Text style={styles.okHint}>已是最新版本，无需更新</Text>;
    }

    if (status === 'ignored') {
      return (
        <View>
          <Text style={styles.hint}>已忽略 v{nextVersion} 的更新提示</Text>
          <Pressable onPress={() => void check({ force: true })}>
            <Text style={styles.link}>仍要查看</Text>
          </Pressable>
        </View>
      );
    }

    if (status === 'unavailable' || status === 'failed') {
      const canRetryDownload = status === 'failed' && release !== null;
      return (
        <View>
          <Text style={styles.warning}>{message ?? '暂时无法检查更新'}</Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void (canRetryDownload ? download() : check({ force: true }))}
          >
            <Text style={styles.primaryBtnText}>{canRetryDownload ? '重试下载' : '重试检查'}</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View>
        <Text style={styles.hint}>支持 APK-Mirror → gh-proxy.com → GitHub 直连回退</Text>
        <Pressable style={styles.primaryBtn} onPress={() => void check()}>
          <Text style={styles.primaryBtnText}>检查更新</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>应用更新</Text>
        <Text style={styles.current}>当前 v{currentVersion}</Text>
      </View>
      {renderBody()}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    padding: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  current: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  hint: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
    lineHeight: 16,
  },
  okHint: {
    fontSize: 12,
    fontWeight: '800',
    color: '#16A34A',
  },
  version: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#0284C7',
    marginBottom: 4,
  },
  notes: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    fontSize: 11,
    color: '#334155',
    lineHeight: 16,
    marginBottom: 8,
  },
  warning: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: 6,
    lineHeight: 16,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 5,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#0284C7',
    borderRadius: 4,
  },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
  },
  link: {
    marginTop: 6,
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0284C7',
  },
});
