/**
 * Mock for react-native-health to prevent native module import crashes in Jest.
 */

const AppleHealthKit = {
  Constants: {
    Permissions: {
      Steps: 'Steps',
      SleepAnalysis: 'SleepAnalysis',
      ActiveEnergyBurned: 'ActiveEnergyBurned',
    },
    ObserverQueries: {},
  },
  initHealthKit: (
    _permissions: object,
    callback: (err: string | null) => void
  ): void => {
    callback(null);
  },
  getSleepSamples: (
    _options: object,
    callback: (err: string | null, results: unknown[]) => void
  ): void => {
    callback(null, []);
  },
  getDailyStepCountSamples: (
    _options: object,
    callback: (err: string | null, results: unknown[]) => void
  ): void => {
    callback(null, []);
  },
};

export default AppleHealthKit;
export const { Constants } = AppleHealthKit;
