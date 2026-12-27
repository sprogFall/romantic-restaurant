import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

const DEBOUNCE_MS = 450;

const pendingValues = new Map<string, string>();
const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>();
let lifecycleBound = false;

function isTestEnv(): boolean {
  return typeof process !== 'undefined' && Boolean(process.env?.JEST_WORKER_ID);
}

export async function flushDebouncedStorage(): Promise<void> {
  const entries = Array.from(pendingValues.entries());
  for (const [key] of entries) {
    const t = pendingTimers.get(key);
    if (t) clearTimeout(t);
    pendingTimers.delete(key);
    pendingValues.delete(key);
  }
  await Promise.all(
    entries.map(([key, value]) => AsyncStorage.setItem(key, value).catch(() => undefined))
  );
}

function bindLifecycleFlush(): void {
  if (lifecycleBound || isTestEnv()) return;
  lifecycleBound = true;

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', () => {
        void flushDebouncedStorage();
      });
    }
    return;
  }

  AppState.addEventListener('change', (nextState) => {
    if (nextState === 'background' || nextState === 'inactive') {
      void flushDebouncedStorage();
    }
  });
}

/**
 * Debounced AsyncStorage adapter for Zustand persist.
 * Prevents serializing & writing to SQLite on every rapid generator tap while
 * guaranteeing flush on background/pagehide so progress is never lost.
 */
export const debouncedAsyncStorage: StateStorage = {
  getItem: async (name: string) => {
    const pending = pendingValues.get(name);
    if (pending !== undefined) return pending;
    return AsyncStorage.getItem(name);
  },

  setItem: async (name: string, value: string) => {
    if (isTestEnv()) {
      await AsyncStorage.setItem(name, value);
      return;
    }
    bindLifecycleFlush();
    pendingValues.set(name, value);
    const prevTimer = pendingTimers.get(name);
    if (prevTimer) clearTimeout(prevTimer);

    const timer = setTimeout(() => {
      pendingTimers.delete(name);
      const latest = pendingValues.get(name);
      if (latest !== undefined) {
        pendingValues.delete(name);
        AsyncStorage.setItem(name, latest).catch(() => undefined);
      }
    }, DEBOUNCE_MS);
    pendingTimers.set(name, timer);
  },

  removeItem: async (name: string) => {
    const prevTimer = pendingTimers.get(name);
    if (prevTimer) clearTimeout(prevTimer);
    pendingTimers.delete(name);
    pendingValues.delete(name);
    await AsyncStorage.removeItem(name);
  },
};
