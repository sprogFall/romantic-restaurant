import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { isNewerVersion } from '../game/appVersion';
import {
  type AppRelease,
  downloadApk,
  fetchLatestRelease,
  getCurrentVersion,
  installApk,
  isAndroid,
  openInstallPermissionSettings,
  verifyDownloadedApk,
} from '../services/updateService';

const IGNORED_VERSION_KEY = 'romantic-harbor-ignored-update-version';

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'upToDate'
  | 'ignored'
  | 'downloading'
  | 'ready'
  | 'unavailable'
  | 'failed';

interface UpdateState {
  status: UpdateStatus;
  release: AppRelease | null;
  downloadedUri: string | null;
  progressPercent: number | null;
  message: string | null;
  check: (options?: { force?: boolean }) => Promise<void>;
  download: () => Promise<void>;
  install: () => Promise<void>;
  openInstallSettings: () => Promise<void>;
  ignoreCurrent: () => Promise<void>;
}

export const useUpdateStore = create<UpdateState>((set, get) => ({
  status: 'idle',
  release: null,
  downloadedUri: null,
  progressPercent: null,
  message: null,

  check: async (options) => {
    const force = options?.force ?? false;
    set({ status: 'checking', message: null });

    const release = await fetchLatestRelease();
    if (!release) {
      set({
        status: 'unavailable',
        release: null,
        message: '暂时无法获取更新信息（可能尚未发布正式版或网络受限）',
      });
      return;
    }

    const current = getCurrentVersion();
    if (!isNewerVersion(release.version, current)) {
      set({ status: 'upToDate', release, message: null });
      return;
    }

    if (!force) {
      const ignored = await AsyncStorage.getItem(IGNORED_VERSION_KEY);
      if (ignored === release.version) {
        set({ status: 'ignored', release, message: null });
        return;
      }
    }

    set({ status: 'available', release, message: null, downloadedUri: null });
  },

  download: async () => {
    const release = get().release;
    if (!release) return;
    if (!isAndroid()) {
      set({
        status: 'failed',
        message: '当前平台不支持应用内安装 APK，请前往 GitHub Releases 下载安卓包。',
      });
      return;
    }

    set({ status: 'downloading', progressPercent: 0, message: null });
    try {
      const uri = await downloadApk(release, (p) => {
        if (p.total && p.total > 0) {
          set({ progressPercent: Math.min(100, Math.floor((p.received / p.total) * 100)) });
        }
      });
      await verifyDownloadedApk(release, uri);
      set({ status: 'ready', downloadedUri: uri, progressPercent: 100, message: null });
    } catch (error) {
      set({
        status: 'failed',
        message: error instanceof Error ? error.message : '安装包下载失败，请稍后重试',
      });
    }
  },

  install: async () => {
    const uri = get().downloadedUri;
    if (!uri) return;
    try {
      await installApk(uri);
      set({ message: null });
    } catch {
      set({
        message: '未能拉起系统安装器，请允许本应用「安装未知应用」后重试。',
      });
    }
  },

  openInstallSettings: async () => {
    await openInstallPermissionSettings();
  },

  ignoreCurrent: async () => {
    const release = get().release;
    if (!release) return;
    await AsyncStorage.setItem(IGNORED_VERSION_KEY, release.version);
    set({ status: 'ignored' });
  },
}));
