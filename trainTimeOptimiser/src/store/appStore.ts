/**
 * Global Zustand store with MMKV persistence.
 * All state mutations use the immutable set(() => ({ ... })) pattern.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { mmkvStorage } from './persist';

export interface SlotScore {
  slot: Date;
  lr_probability: number;
  xgb_probability: number;
  nn_probability: number;
}

export interface PrayerTimes {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface DailyInputs {
  suhoorCarb: number;   // 0–1 meal quality score
  waterIntake: number;  // litres overnight
  date: string;         // ISO date string YYYY-MM-DD
}

export interface AppState {
  scores: SlotScore[];
  prayerTimes: PrayerTimes | null;
  dailyInputs: DailyInputs | null;
  healthDenied: boolean;
  apiStale: boolean;
  setScores: (scores: SlotScore[]) => void;
  setPrayerTimes: (pt: PrayerTimes) => void;
  setDailyInputs: (inputs: DailyInputs) => void;
  setHealthDenied: (denied: boolean) => void;
  setApiStale: (stale: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      scores: [],
      prayerTimes: null,
      dailyInputs: null,
      healthDenied: false,
      apiStale: false,
      setScores: (scores: SlotScore[]) => set(() => ({ scores })),
      setPrayerTimes: (pt: PrayerTimes) => set(() => ({ prayerTimes: pt })),
      setDailyInputs: (inputs: DailyInputs) => set(() => ({ dailyInputs: inputs })),
      setHealthDenied: (denied: boolean) => set(() => ({ healthDenied: denied })),
      setApiStale: (stale: boolean) => set(() => ({ apiStale: stale })),
    }),
    {
      name: 'app-store',
      storage: mmkvStorage,
    },
  ),
);
