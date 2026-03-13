/**
 * App.tsx — root component wiring all providers and data-fetch orchestration.
 *
 * Provider hierarchy (outer to inner):
 *   GestureHandlerRootView → BottomSheetModalProvider → App content
 *
 * Data flow on mount:
 *   1. Request location
 *   2. Parallel fetch: prayer times + weather + health data
 *   3a. If dailyInputs exist for today → scoreAllSlots immediately
 *   3b. Otherwise → open OnboardingSheet; scoring runs after submit
 */
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import * as Location from 'expo-location';
import dayjs from 'dayjs';
import { createMMKV } from 'react-native-mmkv';

import { useAppStore } from './src/store/appStore';
import { fetchPrayerTimes } from './src/services/prayerTimes';
import { fetchWeather } from './src/services/weather';
import { fetchHealthData, HealthData } from './src/services/healthkit';
import { predictAllSlots, SlotPrediction } from './src/services/apiService';
import { SunDial } from './src/components/SunDial/index';
import OnboardingSheet from './src/components/OnboardingSheet/index';
import SlotCard from './src/components/SlotCard/index';
import PrayerOverride from './src/components/PrayerOverride/index';
import type { PrayerTimes } from './src/services/prayerTimes';
import type { WeatherData } from './src/services/weather';
import type { FeaturePayload } from './src/constants/features';

const storage = createMMKV({ id: 'scores-cache' });

// ---------------------------------------------------------------------------
// DataContext — intermediate context assembled before FeaturePayload build
// ---------------------------------------------------------------------------
interface AppDataContext {
  prayerTimes: PrayerTimes | null;
  weather: WeatherData | null;
  health: HealthData | null;
  suhoorCarb: number;
  waterIntake: number;
}

// ---------------------------------------------------------------------------
// buildFeaturePayload — maps AppDataContext to FeaturePayload for the API.
// Constructs a new object; never mutates context.
// Uses sensible defaults when data is unavailable.
// ---------------------------------------------------------------------------
function buildFeaturePayload(ctx: AppDataContext): FeaturePayload {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const hourAngle = (2 * Math.PI * hour) / 24;

  const sleep = ctx.health?.sleep;
  const steps = ctx.health?.steps;

  // Ramadan day: derive from start of Ramadan (approximate)
  const ramadanStart = dayjs().startOf('year').add(2, 'month');
  const ramadanDay = Math.max(1, dayjs().diff(ramadanStart, 'day') + 1);

  return {
    hour_sin: Math.sin(hourAngle),
    hour_cos: Math.cos(hourAngle),
    sleep_duration: sleep?.sleepDuration ?? 7,
    sleep_debt: sleep?.sleepDebt ?? 0,
    sleep_consistency: sleep?.sleepConsistency ?? 0.8,
    steps_total: steps?.stepsTotal ?? 0,
    steps_last_3h: steps?.stepsLast3h(now) ?? 0,
    ambient_temp: ctx.weather?.tempC ?? 20,
    is_ramadan: 1,
    ramadan_day: ramadanDay,
    fasting_hours: 14,
    water_last_4h: Math.min(ctx.waterIntake, ctx.waterIntake * 0.25),
    suhoor_carb: ctx.suhoorCarb,
    water_intake: ctx.waterIntake,
    duration_min: 45,
  };
}

// ---------------------------------------------------------------------------
// slotIndexToHour — maps 0-based slot index to hour of day (6am start)
// ---------------------------------------------------------------------------
function slotIndexToHour(index: number): number {
  return 6 + index * 0.5;
}

// ---------------------------------------------------------------------------
// generateSlotSummary — natural language summary for a scored slot
// ---------------------------------------------------------------------------
function generateSlotSummary(score: number, hour: number): string {
  const h = Math.floor(hour);
  const period = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

  if (score >= 0.7) {
    return `Great ${period} slot — your body is primed for training at this time.`;
  }
  if (score >= 0.4) {
    return `Moderate ${period} slot — performance may be average; hydrate well.`;
  }
  return `Low-quality ${period} slot — consider resting or light activity only.`;
}

export default function App(): React.ReactElement {
  // Store state
  const scores = useAppStore((s) => s.scores);
  const prayerTimes = useAppStore((s) => s.prayerTimes);
  const dailyInputs = useAppStore((s) => s.dailyInputs);
  const healthDenied = useAppStore((s) => s.healthDenied);
  const apiStale = useAppStore((s) => s.apiStale);
  const setScores = useAppStore((s) => s.setScores);
  const setPrayerTimes = useAppStore((s) => s.setPrayerTimes);
  const setDailyInputs = useAppStore((s) => s.setDailyInputs);
  const setHealthDenied = useAppStore((s) => s.setHealthDenied);
  const setApiStale = useAppStore((s) => s.setApiStale);

  // Local UI state
  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [prayerOverrideVisible, setPrayerOverrideVisible] = useState(false);

  // ---------------------------------------------------------------------------
  // scoreAllSlots — fetch predictions for all slots, store + cache on success,
  // load stale cache on failure.
  // ---------------------------------------------------------------------------
  async function scoreAllSlots(ctx: AppDataContext): Promise<void> {
    const cacheKey = `scores-${dayjs().format('YYYY-MM-DD')}`;
    try {
      const payload = buildFeaturePayload(ctx);
      const predictions: SlotPrediction[] = await predictAllSlots(new Date(), payload);
      setScores(predictions);
      setApiStale(false);
      storage.set(cacheKey, JSON.stringify(predictions));
    } catch {
      setApiStale(true);
      const cached = storage.getString(cacheKey);
      if (cached) {
        setScores(JSON.parse(cached) as SlotPrediction[]);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // handleOnboardingSubmit — persist daily inputs then trigger scoring
  // ---------------------------------------------------------------------------
  async function handleOnboardingSubmit(inputs: {
    suhoorCarb: number;
    waterIntake: number;
  }): Promise<void> {
    const updatedInputs = { ...inputs, date: dayjs().format('YYYY-MM-DD') };
    setDailyInputs(updatedInputs);
    setOnboardingVisible(false);

    const ctx: AppDataContext = {
      prayerTimes,
      weather: null,
      health: null,
      suhoorCarb: inputs.suhoorCarb,
      waterIntake: inputs.waterIntake,
    };
    await scoreAllSlots(ctx);
  }

  // ---------------------------------------------------------------------------
  // handlePrayerOverrideSave — merge overrides into store immutably
  // ---------------------------------------------------------------------------
  function handlePrayerOverrideSave(
    overrides: Partial<PrayerTimes>,
  ): void {
    if (prayerTimes) {
      setPrayerTimes({ ...prayerTimes, ...overrides });
    }
    setPrayerOverrideVisible(false);
  }

  // ---------------------------------------------------------------------------
  // init useEffect — parallel data fetch on mount
  // ---------------------------------------------------------------------------
  useEffect(() => {
    async function init(): Promise<void> {
      // 1. Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        // Cannot fetch prayer times or weather without location — show onboarding
        setOnboardingVisible(true);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;

      // 2. Fetch prayer times, weather, and health in parallel — fail independently
      const [prayerResult, weatherResult, healthResult] = await Promise.allSettled([
        fetchPrayerTimes(latitude, longitude),
        fetchWeather(latitude, longitude),
        fetchHealthData(),
      ]);

      // 3. Handle individual results — never silently swallow errors
      if (prayerResult.status === 'fulfilled') {
        setPrayerTimes(prayerResult.value);
      }

      const weather =
        weatherResult.status === 'fulfilled' ? weatherResult.value : null;

      const health =
        healthResult.status === 'fulfilled' ? healthResult.value : null;

      if (healthResult.status === 'rejected') {
        setHealthDenied(true);
      }

      // 4. Score or open onboarding
      const today = dayjs().format('YYYY-MM-DD');
      if (dailyInputs?.date === today) {
        const ctx: AppDataContext = {
          prayerTimes:
            prayerResult.status === 'fulfilled' ? prayerResult.value : null,
          weather,
          health,
          suhoorCarb: dailyInputs.suhoorCarb,
          waterIntake: dailyInputs.waterIntake,
        };
        await scoreAllSlots(ctx);
      } else {
        setOnboardingVisible(true);
      }
    }

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------
  // Derive dial scores (number[]) from SlotPrediction[]
  // Use average of lr_probability and xgb_probability as composite score
  // ---------------------------------------------------------------------------
  const dialScores: number[] = scores.map(
    (s) => (s.lr_probability + s.xgb_probability) / 2,
  );

  // ---------------------------------------------------------------------------
  // Derive selected slot card data
  // ---------------------------------------------------------------------------
  const selectedScore =
    selectedSlot !== null ? dialScores[selectedSlot] ?? 0 : 0;
  const selectedHour =
    selectedSlot !== null ? slotIndexToHour(selectedSlot) : 0;
  const selectedSummary =
    selectedSlot !== null
      ? generateSlotSummary(selectedScore, selectedHour)
      : '';

  return (
    <GestureHandlerRootView style={styles.root}>
      <BottomSheetModalProvider>
        <View style={styles.container}>
          {/* API stale banner */}
          {apiStale && (
            <View style={styles.staleBanner} testID="stale-banner">
              <Text style={styles.staleBannerText}>
                Showing cached scores — tap to retry
              </Text>
            </View>
          )}

          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Prayer override button */}
            <View style={styles.headerRow}>
              <Pressable
                testID="prayer-override-btn"
                style={styles.overrideBtn}
                onPress={() => setPrayerOverrideVisible(true)}
              >
                <Text style={styles.overrideBtnText}>Edit Prayer Times</Text>
              </Pressable>
            </View>

            {/* Sun Dial */}
            <SunDial
              scores={dialScores}
              prayerTimes={prayerTimes}
              healthDenied={healthDenied}
              selectedSlot={selectedSlot}
              onSlotPress={(index: number) =>
                setSelectedSlot((prev) => (prev === index ? null : index))
              }
            />

            {/* Slot card on segment tap */}
            {selectedSlot !== null && (
              <SlotCard
                score={selectedScore}
                summary={selectedSummary}
                hour={selectedHour}
                onDismiss={() => setSelectedSlot(null)}
              />
            )}
          </ScrollView>

          {/* Onboarding sheet overlay */}
          <OnboardingSheet
            visible={onboardingVisible}
            onSubmit={handleOnboardingSubmit}
          />

          {/* Prayer override sheet overlay */}
          {prayerOverrideVisible && prayerTimes && (
            <PrayerOverride
              prayerTimes={prayerTimes}
              onSave={handlePrayerOverrideSave}
              onDismiss={() => setPrayerOverrideVisible(false)}
            />
          )}
        </View>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#0D0D1A',
  },
  scrollContent: {
    paddingBottom: 32,
    alignItems: 'center',
  },
  staleBanner: {
    backgroundColor: '#4A3000',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  staleBannerText: {
    color: '#FFA726',
    fontSize: 13,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 8,
  },
  overrideBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C9A84C',
  },
  overrideBtnText: {
    color: '#C9A84C',
    fontSize: 12,
  },
});
