/**
 * HealthKit data service.
 * In __DEV__ mode returns deterministic mock data (no native bridge needed).
 * In production wraps AppleHealthKit with typed errors.
 */
import AppleHealthKit, {
  HealthKitPermissions,
  HealthValue,
} from 'react-native-health';

export interface SleepData {
  sleepDuration: number;    // hours last night
  sleepDebt: number;        // cumulative deficit hours (rolling 7 days)
  sleepConsistency: number; // 0–1, lower variance in start times = higher score
}

export interface StepsData {
  stepsTotal: number;
  stepsLast3h: (slot: Date) => number;
}

export interface HealthData {
  sleep: SleepData;
  steps: StepsData;
}

export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

const PERMISSIONS: HealthKitPermissions = {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.SleepAnalysis,
      AppleHealthKit.Constants.Permissions.StepCount,
    ],
    write: [],
  },
};

function initHealthKit(): Promise<void> {
  return new Promise((resolve, reject) => {
    AppleHealthKit.initHealthKit(PERMISSIONS, (error: string) => {
      if (error) {
        reject(new ServiceError(`HealthKit init failed: ${error}`, 'HK_INIT_ERROR'));
      } else {
        resolve();
      }
    });
  });
}

function querySleepSamples(startDate: string, endDate: string): Promise<HealthValue[]> {
  return new Promise((resolve, reject) => {
    AppleHealthKit.getSleepSamples(
      { startDate, endDate },
      (error: string, results: HealthValue[]) => {
        if (error) {
          reject(new ServiceError(`Sleep query failed: ${error}`, 'HK_SLEEP_ERROR'));
        } else {
          resolve(results);
        }
      },
    );
  });
}

function queryStepCount(
  startDate: string,
  endDate: string,
): Promise<HealthValue[]> {
  return new Promise((resolve, reject) => {
    AppleHealthKit.getDailyStepCountSamples(
      { startDate, endDate },
      (error: string, results: HealthValue[]) => {
        if (error) {
          reject(new ServiceError(`Steps query failed: ${error}`, 'HK_STEPS_ERROR'));
        } else {
          resolve(results);
        }
      },
    );
  });
}

function computeSleepData(samples: HealthValue[]): SleepData {
  if (samples.length === 0) {
    return { sleepDuration: 0, sleepDebt: 0, sleepConsistency: 0 };
  }

  // Last night's sleep duration (most recent sample)
  const lastSample = samples[samples.length - 1];
  const startMs = new Date(lastSample.startDate as string).getTime();
  const endMs = new Date(lastSample.endDate as string).getTime();
  const sleepDuration = Math.max(0, (endMs - startMs) / (1000 * 60 * 60));

  // Sleep debt: rolling 7-day cumulative deficit (target = 8h/night)
  const TARGET_HOURS = 8;
  const DAYS = 7;
  const dailyDurations: number[] = [];

  for (let i = 0; i < DAYS; i++) {
    const dayStart = new Date();
    dayStart.setDate(dayStart.getDate() - i - 1);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    const dayTotal = samples
      .filter((s) => {
        const t = new Date(s.startDate as string).getTime();
        return t >= dayStart.getTime() && t <= dayEnd.getTime();
      })
      .reduce((sum, s) => {
        const dur =
          (new Date(s.endDate as string).getTime() -
            new Date(s.startDate as string).getTime()) /
          (1000 * 60 * 60);
        return sum + Math.max(0, dur);
      }, 0);

    dailyDurations.push(dayTotal);
  }

  const sleepDebt = dailyDurations.reduce(
    (sum, d) => sum + Math.max(0, TARGET_HOURS - d),
    0,
  );

  // Sleep consistency: 1 - normalised std-dev of sleep start times
  const startMinutes = samples.map((s) => {
    const d = new Date(s.startDate as string);
    return d.getHours() * 60 + d.getMinutes();
  });

  const mean = startMinutes.reduce((a, b) => a + b, 0) / startMinutes.length;
  const variance =
    startMinutes.reduce((sum, m) => sum + (m - mean) ** 2, 0) /
    startMinutes.length;
  const stdDev = Math.sqrt(variance);
  // Normalise by 120 minutes (2h = worst expected deviation)
  const sleepConsistency = Math.max(0, 1 - stdDev / 120);

  return { sleepDuration, sleepDebt, sleepConsistency };
}

async function fetchProductionHealthData(): Promise<HealthData> {
  await initHealthKit();

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(18, 0, 0, 0);

  const [sleepSamples, stepSamples] = await Promise.all([
    querySleepSamples(sevenDaysAgo.toISOString(), now.toISOString()),
    queryStepCount(
      new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
      now.toISOString(),
    ),
  ]);

  const sleep = computeSleepData(sleepSamples);
  const stepsTotal = stepSamples.reduce(
    (sum, s) => sum + ((s.value as number) ?? 0),
    0,
  );

  const steps: StepsData = {
    stepsTotal,
    stepsLast3h: (slot: Date): number => {
      const slotMs = slot.getTime();
      const threeHoursAgo = slotMs - 3 * 60 * 60 * 1000;
      return stepSamples
        .filter((s) => {
          const t = new Date(s.startDate as string).getTime();
          return t >= threeHoursAgo && t <= slotMs;
        })
        .reduce((sum, s) => sum + ((s.value as number) ?? 0), 0);
    },
  };

  return { sleep, steps };
}

function fetchMockHealthData(): HealthData {
  const stepsTotal = 4200;
  return {
    sleep: {
      sleepDuration: 7.5,
      sleepDebt: 0.5,
      sleepConsistency: 0.8,
    },
    steps: {
      stepsTotal,
      stepsLast3h: (_slot: Date): number => Math.floor(stepsTotal * 0.15),
    },
  };
}

export async function fetchHealthData(): Promise<HealthData> {
  if (__DEV__) {
    return fetchMockHealthData();
  }
  return fetchProductionHealthData();
}
