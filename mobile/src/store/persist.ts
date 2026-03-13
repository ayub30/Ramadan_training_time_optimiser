/**
 * MMKV-backed storage adapter for Zustand persist middleware.
 * Wraps react-native-mmkv with the createJSONStorage contract.
 */
import { createMMKV } from 'react-native-mmkv';
import { createJSONStorage } from 'zustand/middleware';

const storage = createMMKV({ id: 'app-store' });

export const mmkvStorage = createJSONStorage(() => ({
  getItem: (key: string): string | null => storage.getString(key) ?? null,
  setItem: (key: string, value: string): void => storage.set(key, value),
  removeItem: (key: string): void => { storage.remove(key); },
}));
