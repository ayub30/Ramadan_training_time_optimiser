import type { Config } from 'jest';

const config: Config = {
  preset: 'jest-expo',
  moduleNameMapper: {
    'react-native-health': '<rootDir>/src/__mocks__/react-native-health.ts',
    'react-native-mmkv': '<rootDir>/src/__mocks__/react-native-mmkv.ts',
    '^react-native-reanimated$': '<rootDir>/src/__mocks__/react-native-reanimated.ts',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-worklets)',
  ],
};

export default config;
