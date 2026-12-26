import { isNewerVersion, normalizeVersionTag, parseAppVersion } from '../game/appVersion';
import { extractApkMirrors, toDisplayNotes } from '../game/releaseNotes';
import {
  type AppRelease,
  GITHUB_PROXY_PREFIXES,
  buildProxyUrl,
  downloadWithFallback,
  resolveDownloadUrls,
  toAppRelease,
} from './updateService';

describe('appVersion', () => {
  it('parses and compares semantic versions including v prefix', () => {
    expect(normalizeVersionTag('v0.2.0')).toBe('0.2.0');
    expect(parseAppVersion('build-42')).toBeNull();
    expect(isNewerVersion('v0.2.0', '0.1.0')).toBe(true);
    expect(isNewerVersion('0.1.0', '0.1.0')).toBe(false);
    expect(isNewerVersion('0.1.0-beta.1', '0.1.0')).toBe(false);
    expect(isNewerVersion('build-12', '0.1.0')).toBe(false);
  });
});

describe('releaseNotes', () => {
  it('extracts https mirrors and strips metadata lines for display', () => {
    const notes = [
      '新增冬日秘境地图与雪橇大升级！',
      'APK-Mirror: https://mirror.example.com/app.apk',
      'APK-Mirror: http://insecure.example.com/app.apk',
      'SHA256: ' + 'a'.repeat(64),
    ].join('\n');

    expect(extractApkMirrors(notes)).toEqual(['https://mirror.example.com/app.apk']);
    expect(toDisplayNotes(notes)).toBe('新增冬日秘境地图与雪橇大升级！');
  });
});

describe('updateService', () => {
  const sample: AppRelease = {
    version: '0.2.0',
    tag: 'v0.2.0',
    notes: '更新日志',
    apkUrl: 'https://github.com/sprogFall/romantic-restaurant/releases/download/v0.2.0/romantic-harbor-v0.2.0.apk',
    apkName: 'romantic-harbor-v0.2.0.apk',
    apkSize: 12345,
    sha256: null,
    mirrors: ['https://cdn.example.com/rh.apk'],
  };

  it('orders download URLs as APK-Mirror -> ranked China proxies -> GitHub direct', () => {
    expect(buildProxyUrl(sample.apkUrl)).toBe(`${GITHUB_PROXY_PREFIXES[0]}${sample.apkUrl}`);
    expect(resolveDownloadUrls(sample)).toEqual([
      'https://cdn.example.com/rh.apk',
      ...GITHUB_PROXY_PREFIXES.map((prefix) => `${prefix}${sample.apkUrl}`),
      sample.apkUrl,
    ]);
  });

  it('falls back to the next mirror when an earlier URL fails', async () => {
    const tried: string[] = [];
    const expectedLen = resolveDownloadUrls(sample).length;
    const uri = await downloadWithFallback(sample, async (url) => {
      tried.push(url);
      if (tried.length < expectedLen) throw new Error('timeout');
      return 'file:///ok.apk';
    });
    expect(uri).toBe('file:///ok.apk');
    expect(tried.length).toBe(expectedLen);
  });

  it('filters out draft and prerelease GitHub releases', () => {
    expect(
      toAppRelease({
        tag_name: 'build-1',
        prerelease: true,
        assets: [{ name: 'a.apk', browser_download_url: sample.apkUrl }],
      })
    ).toBeNull();
    expect(
      toAppRelease({
        tag_name: 'v0.2.0',
        assets: [{ name: 'romantic-harbor-v0.2.0.apk', size: 100, browser_download_url: sample.apkUrl }],
      })?.version
    ).toBe('0.2.0');
  });
});
