import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { AUDIO_ASSETS } from './assets';

type SfxKey = keyof typeof AUDIO_ASSETS;

const soundCache = new Map<SfxKey, Audio.Sound>();
let audioPrepared = false;

async function ensureAudioMode(): Promise<void> {
  if (audioPrepared || Platform.OS === 'web') return;
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: false,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
    audioPrepared = true;
  } catch {
    // Ignore unsupported audio environments
  }
}

export async function playSfx(key: SfxKey, enabled: boolean): Promise<void> {
  if (!enabled) return;
  try {
    await ensureAudioMode();
    let sound = soundCache.get(key);
    if (!sound) {
      const created = await Audio.Sound.createAsync(AUDIO_ASSETS[key], {
        shouldPlay: false,
        volume: key === 'pop' ? 0.55 : 0.72,
      });
      sound = created.sound;
      soundCache.set(key, sound);
    }
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch {
    // Ignore transient audio playback failures (e.g., browser autoplay guard)
  }
}

export async function triggerHaptic(
  kind: 'tap' | 'merge' | 'success' | 'error',
  enabled: boolean
): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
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
