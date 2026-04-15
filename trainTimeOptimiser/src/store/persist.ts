/**
 * AsyncStorage-backed storage adapter for Zustand persist middleware.
 * Uses @react-native-async-storage/async-storage — compatible with Expo Go.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

export const mmkvStorage = createJSONStorage(() => AsyncStorage);
