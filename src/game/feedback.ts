import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { AUDIO_ASSETS } from './assets';

type SfxKey = keyof typeof AUDIO_ASSETS;

const SFX_VOLUME: Record<SfxKey, number> = {
  pop: 0.85,
  merge: 1.0,
  coin: 0.95,
  order: 1.0,
  renovate: 1.0,
  error: 0.9,
};

const soundCache = new Map<SfxKey, Audio.Sound>();
const loadingMap = new Map<SfxKey, Promise<Audio.Sound | null>>();
const lastPlayedAt = new Map<SfxKey, number>();
let lastHapticAt = 0;
let audioPrepared = false;
let audioModePromise: Promise<void> | null = null;

function isTestEnv(): boolean {
  return typeof process !== 'undefined' && Boolean(process.env?.JEST_WORKER_ID);
}

async function ensureAudioMode(): Promise<void> {
  if (audioPrepared || Platform.OS === 'web') return;
  if (audioModePromise) return audioModePromise;

  audioModePromise = (async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
        interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
        playThroughEarpieceAndroid: false,
      });
      audioPrepared = true;
    } catch (err) {
      if (__DEV__) {
        console.warn('[audio] setAudioModeAsync failed:', err);
      }
    } finally {
      audioModePromise = null;
    }
  })();

  return audioModePromise;
}

async function createSound(key: SfxKey): Promise<Audio.Sound | null> {
  const baseStatus = {
    shouldPlay: false,
    volume: SFX_VOLUME[key],
  };

  if (Platform.OS === 'android') {
    try {
      const { sound } = await Audio.Sound.createAsync(AUDIO_ASSETS[key], {
        ...baseStatus,
        androidImplementation: 'MediaPlayer',
      });
      return sound;
    } catch (err) {
      if (__DEV__) {
        console.warn(`[audio] MediaPlayer load failed for ${key}, falling back:`, err);
      }
    }
  }

  try {
    const { sound } = await Audio.Sound.createAsync(AUDIO_ASSETS[key], baseStatus);
    return sound;
  } catch (err) {
    if (__DEV__) {
      console.warn(`[audio] createAsync failed for ${key}:`, err);
    }
    return null;
  }
}

async function getOrLoadSound(key: SfxKey): Promise<Audio.Sound | null> {
  const cached = soundCache.get(key);
  if (cached) return cached;

  const existingPromise = loadingMap.get(key);
  if (existingPromise) return existingPromise;

  const loadPromise = createSound(key).then((sound) => {
    loadingMap.delete(key);
    if (sound) {
      soundCache.set(key, sound);
    }
    return sound;
  });
  loadingMap.set(key, loadPromise);
  return loadPromise;
}

function evictSound(key: SfxKey, sound: Audio.Sound): void {
  if (soundCache.get(key) === sound) {
    soundCache.delete(key);
  }
  sound.unloadAsync().catch(() => {});
}

/** Preload short SFX assets on native so first tap has zero delay */
export async function preloadSfx(): Promise<void> {
  if (Platform.OS === 'web') return;
  await ensureAudioMode();
  const keys = Object.keys(AUDIO_ASSETS) as SfxKey[];
  await Promise.all(keys.map((key) => getOrLoadSound(key)));
}

export async function playSfx(key: SfxKey, enabled: boolean): Promise<void> {
  if (!enabled) return;
  if (!isTestEnv()) {
    const now = Date.now();
    const minGap = key === 'pop' ? 55 : 40;
    const prev = lastPlayedAt.get(key) ?? 0;
    if (now - prev < minGap) return;
    lastPlayedAt.set(key, now);
  }
  await ensureAudioMode();
  const volume = SFX_VOLUME[key];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const sound = await getOrLoadSound(key);
    if (!sound) return;
    try {
      await sound.replayAsync({ shouldPlay: true, volume });
      return;
    } catch (err) {
      // Evict stale/released native player handle and retry once cleanly
      evictSound(key, sound);
      if (attempt === 1 && __DEV__) {
        console.warn(`[audio] replayAsync failed for ${key}:`, err);
      }
    }
  }
}

export async function triggerHaptic(
  kind: 'tap' | 'merge' | 'success' | 'error',
  enabled: boolean
): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  if (!isTestEnv()) {
    const now = Date.now();
    if (now - lastHapticAt < 45) return;
    lastHapticAt = now;
  }
  try {
    if (kind === 'tap') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (kind === 'merge') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  } catch {
    // Ignore if device has no haptic motor
  }
}
