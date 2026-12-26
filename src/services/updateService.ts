import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';
import { normalizeVersionTag } from '../game/appVersion';
import { extractApkMirrors, extractSha256 } from '../game/releaseNotes';

export const UPDATE_REPOSITORY = 'sprogFall/romantic-restaurant';
export const LATEST_RELEASE_URL = `https://api.github.com/repos/${UPDATE_REPOSITORY}/releases/latest`;
/**
 * 国内 GitHub Release 加速节点列表（按实测吞吐从高到低排序）。
 * 若某节点限速/超时，将自动竞速优选或按序回退到下一节点。
 */
export const GITHUB_PROXY_PREFIXES = [
  'https://edgeone.gh-proxy.org/',
  'https://ghproxy.vip/',
  'https://gh-proxy.com/',
] as const;
export const GITHUB_PROXY_PREFIX = GITHUB_PROXY_PREFIXES[0];
export const UPDATE_DIRECTORY = `${FileSystem.documentDirectory ?? ''}updates/`;
const REQUEST_TIMEOUT_MS = 25_000;
const PROBE_TIMEOUT_MS = 4_000;

export interface GithubReleaseAsset {
  name: string;
  size?: number;
  browser_download_url: string;
}

export interface GithubReleaseRow {
  tag_name: string;
  name?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GithubReleaseAsset[];
}

export interface AppRelease {
  version: string;
  tag: string;
  notes: string;
  apkUrl: string;
  apkName: string;
  apkSize: number | null;
  sha256: string | null;
  mirrors: string[];
}

export interface DownloadProgress {
  received: number;
  total: number | null;
}

export const isAndroid = (): boolean => Platform.OS === 'android';

export const getCurrentVersion = (): string => Constants.expoConfig?.version ?? '0.1.0';

const packageName = (): string => Constants.expoConfig?.android?.package ?? 'com.romanticharbor.merge';

export function toAppRelease(row: GithubReleaseRow): AppRelease | null {
  if (row.draft || row.prerelease) return null;
  const version = normalizeVersionTag(row.tag_name);
  if (!version) return null;
  const apk = (row.assets ?? []).find((a) => a.name.toLowerCase().endsWith('.apk'));
  if (!apk || !apk.browser_download_url) return null;
  const notes = row.body ?? '';
  return {
    version,
    tag: row.tag_name,
    notes,
    apkUrl: apk.browser_download_url,
    apkName: apk.name,
    apkSize: typeof apk.size === 'number' && apk.size > 0 ? apk.size : null,
    sha256: extractSha256(notes),
    mirrors: extractApkMirrors(notes),
  };
}

/** GitHub Release 下载链接 → 指定加速代理地址 */
export function buildProxyUrl(url: string, prefix: string = GITHUB_PROXY_PREFIX): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.host !== 'github.com') return null;
  if (!parsed.pathname.includes('/releases/download/')) return null;
  return `${prefix}${parsed.toString()}`;
}

/** 优先级：Release 显式 APK-Mirror → 多国内加速节点 → GitHub 直连（去重） */
export function resolveDownloadUrls(release: AppRelease): string[] {
  const candidates = [...release.mirrors];
  for (const prefix of GITHUB_PROXY_PREFIXES) {
    const proxy = buildProxyUrl(release.apkUrl, prefix);
    if (proxy !== null) candidates.push(proxy);
  }
  candidates.push(release.apkUrl);

  const seen = new Set<string>();
  return candidates.filter((url) => (seen.has(url) ? false : (seen.add(url), true)));
}

/**
 * 并发探测各候选镜像首段（64KB）响应速度，把实际吞吐最快且可用的节点排到最前。
 * 若探测全部超时或环境不支持 Range，则回退保留原始优先级顺序。
 */
export async function rankDownloadUrls(urls: string[]): Promise<string[]> {
  if (urls.length <= 1 || typeof fetch !== 'function') return urls;

  const probeOne = async (url: string): Promise<{ url: string; elapsedMs: number } | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    const start = Date.now();
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { Range: 'bytes=0-65535' },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      // 读取实际响应体，避免只看响应头误判“假快真卡流”的限速节点
      await res.arrayBuffer();
      return { url, elapsedMs: Date.now() - start };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  const results = await Promise.all(urls.map(probeOne));
  const fast = results
    .filter((r): r is { url: string; elapsedMs: number } => r !== null)
    .sort((a, b) => a.elapsedMs - b.elapsedMs)
    .map((r) => r.url);

  if (fast.length === 0) return urls;
  const remaining = urls.filter((u) => !fast.includes(u));
  return [...fast, ...remaining];
}

export function apkFileName(version: string): string {
  return `romantic-harbor-${version || 'latest'}.apk`;
}

export async function downloadWithFallback(
  release: AppRelease,
  download: (url: string, onProgress: (progress: DownloadProgress) => void) => Promise<string>,
  onProgress?: (progress: DownloadProgress) => void,
  rankedUrls?: string[]
): Promise<string> {
  const urls = rankedUrls ?? resolveDownloadUrls(release);
  let lastError: unknown = null;

  for (const url of urls) {
    try {
      return await download(url, (p) => onProgress?.(p));
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('安装包下载失败，请稍后重试');
}

export async function fetchLatestRelease(): Promise<AppRelease | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(LATEST_RELEASE_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const row = (await response.json()) as GithubReleaseRow;
    return toAppRelease(row);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function ensureUpdateDirectory(): Promise<void> {
  const info = await FileSystem.getInfoAsync(UPDATE_DIRECTORY);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(UPDATE_DIRECTORY, { intermediates: true });
  }
}

export async function clearDownloadedApks(): Promise<void> {
  try {
    const names = await FileSystem.readDirectoryAsync(UPDATE_DIRECTORY);
    await Promise.all(
      names
        .filter((name) => name.toLowerCase().endsWith('.apk'))
        .map((name) => FileSystem.deleteAsync(`${UPDATE_DIRECTORY}${name}`, { idempotent: true }))
    );
  } catch {
    // 忽略目录尚不存在等非致命错误
  }
}

export async function downloadApk(
  release: AppRelease,
  onProgress?: (progress: DownloadProgress) => void
): Promise<string> {
  await ensureUpdateDirectory();
  await clearDownloadedApks();

  const fileUri = `${UPDATE_DIRECTORY}${apkFileName(release.version)}`;
  const rankedUrls = await rankDownloadUrls(resolveDownloadUrls(release));

  return downloadWithFallback(
    release,
    async (url, report) => {
      const resumable = FileSystem.createDownloadResumable(url, fileUri, {}, (snapshot) => {
        report({
          received: snapshot.totalBytesWritten,
          total: snapshot.totalBytesExpectedToWrite > 0 ? snapshot.totalBytesExpectedToWrite : null,
        });
      });

      const result = await resumable.downloadAsync();
      if (!result) throw new Error('安装包下载中断，请重试');
      if (typeof result.status === 'number' && (result.status < 200 || result.status >= 300)) {
        throw new Error(`安装包下载失败（HTTP ${result.status}）`);
      }
      return result.uri;
    },
    onProgress,
    rankedUrls
  );
}

/** 校验安装包存在且文件大小与 Release 资产一致；签名完整性由 Android 安装器兜底 */
export async function verifyDownloadedApk(release: AppRelease, uri: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(uri, { size: true });
  if (!info.exists) throw new Error('安装包不存在，请重新下载');

  const actualSize = typeof info.size === 'number' ? info.size : 0;
  if (release.apkSize !== null && actualSize !== release.apkSize) {
    await FileSystem.deleteAsync(uri, { idempotent: true });
    throw new Error('安装包大小与发布信息不一致，请重新下载');
  }
}

export async function installApk(uri: string): Promise<void> {
  if (!isAndroid()) throw new Error('当前仅支持 Android 应用内更新');

  const contentUri = await FileSystem.getContentUriAsync(uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}

export async function openInstallPermissionSettings(): Promise<void> {
  if (!isAndroid()) return;
  await IntentLauncher.startActivityAsync('android.settings.MANAGE_UNKNOWN_APP_SOURCES', {
    data: `package:${packageName()}`,
  });
}
