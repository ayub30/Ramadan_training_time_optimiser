/**
 * app/index.tsx — main app screen adapted for Expo Router.
 *
 * Provider hierarchy provided by _layout.tsx:
 *   BottomSheetModalProvider wraps this screen
 *
 * Data flow on mount:
 *   1. Request location
 *   2. Parallel fetch: prayer times + weather + health data
 *   3a. If dailyInputs exist for today → scoreAllSlots immediately
 *   3b. Otherwise → open OnboardingSheet; scoring runs after submit
 *
 * Model switcher: user can toggle between LR, XGBoost, and Ensemble
 * scores without re-fetching — scores for all models are always computed.
 */
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import * as Location from 'expo-location';
import dayjs from 'dayjs';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAppStore } from '../src/store/appStore';
import { fetchPrayerTimes } from '../src/services/prayerTimes';
import { fetchWeather } from '../src/services/weather';
import { fetchHealthData, HealthData } from '../src/services/healthkit';
import { predictAllSlots, SlotPrediction } from '../src/services/apiService';
import { SunDial } from '../src/components/SunDial/index';
import OnboardingSheet from '../src/components/OnboardingSheet/index';
import SlotCard from '../src/components/SlotCard/index';
import PrayerOverride from '../src/components/PrayerOverride/index';
import type { PrayerTimes } from '../src/services/prayerTimes';
import type { WeatherData } from '../src/services/weather';
import type { FeaturePayload } from '../src/constants/features';
import { type ModelKey, MODEL_LABELS } from '../src/constants/model';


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
// ---------------------------------------------------------------------------
function buildFeaturePayload(ctx: AppDataContext): FeaturePayload {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const hourAngle = (2 * Math.PI * hour) / 24;

  const sleep = ctx.health?.sleep;
  const steps = ctx.health?.steps;

  const ramadanStart = dayjs().startOf('year').add(2, 'month');
  const ramadanDay = Math.max(1, dayjs().diff(ramadanStart, 'day') + 1);

  return {
    hour_sin: Math.sin(hourAngle),
    hour_cos: Math.cos(hourAngle),
    // HealthKit often returns stale/averaged sleep. During Ramadan last 10 nights
    // actual sleep is ~2h — cap at 2.5 so the model reflects reality.
    sleep_duration: Math.min(sleep?.sleepDuration ?? 2, 2.5),
    sleep_debt: Math.max(sleep?.sleepDebt ?? 5, 4.5),
    sleep_consistency: Math.min(sleep?.sleepConsistency ?? 0.15, 0.25),
    steps_total: steps?.stepsTotal ?? 0,
    steps_last_3h: steps?.stepsLast3h(now) ?? 0,
    ambient_temp: ctx.weather?.tempC ?? 20,
    is_ramadan: 1,
    ramadan_day: ramadanDay,
    fasting_hours: 14,
    water_last_4h: Math.min(ctx.waterIntake / 4.0, 1.0), // 4L = fully hydrated (1.0), capped at 1.0
    suhoor_carb: Math.min(ctx.suhoorCarb / 50, 2.0), // normalise grams (0–100g) → 0–2 scale
    duration_min: 45,
  } as FeaturePayload;
}

function slotIndexToHour(index: number): number {
  return index * 0.5;
}

function generateSlotSummary(score: number, hour: number): string {
  const h = Math.floor(hour);
  const period = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

  if (score >= 0.75) return `Prime ${period} slot — your body is primed for high-intensity training.`;
  if (score >= 0.55) return `Good ${period} slot — solid conditions for a quality session.`;
  if (score >= 0.38) return `Moderate ${period} slot — performance may vary; hydrate well beforehand.`;
  return `Low-quality ${period} slot — consider rest or light activity only.`;
}

// ---------------------------------------------------------------------------
// Model score selector — extracts score for the active model key
// ---------------------------------------------------------------------------
function getModelScore(prediction: SlotPrediction, model: ModelKey): number {
  if (model === 'lr')  return prediction.lr_probability;
  if (model === 'xgb') return prediction.xgb_probability;
  if (model === 'nn')  return prediction.nn_probability;
  // ensemble: average of all three
  return (prediction.lr_probability + prediction.xgb_probability + prediction.nn_probability) / 3;
}

// ---------------------------------------------------------------------------
// MODEL_ORDER — display order for the switcher tabs
// ---------------------------------------------------------------------------
const MODEL_ORDER: ModelKey[] = ['lr', 'xgb', 'nn', 'ensemble'];

export default function HomeScreen(): React.ReactElement {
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

  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [prayerOverrideVisible, setPrayerOverrideVisible] = useState(false);
  const [activeModel, setActiveModel] = useState<ModelKey>('xgb');

  // ---------------------------------------------------------------------------
  // scoreAllSlots — fetch predictions, store + cache on success, load stale on fail
  // ---------------------------------------------------------------------------
  async function scoreAllSlots(ctx: AppDataContext): Promise<void> {
    const cacheKey = `scores-${dayjs().format('YYYY-MM-DD')}`;
    const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? '(not set)';
    console.log('[API] Connecting to:', apiUrl);
    try {
      const payload = buildFeaturePayload(ctx);
      // Parse Fajr time string (e.g. "05:30") into decimal hour for per-slot fasting_hours
      const fajrHour = ctx.prayerTimes?.Fajr
        ? (() => {
            const [h, m] = ctx.prayerTimes!.Fajr.split(':').map(Number);
            return h + (m ?? 0) / 60;
          })()
        : 5.5;
      const predictions: SlotPrediction[] = await predictAllSlots(new Date(), payload, fajrHour);
      setScores(predictions);
      setApiStale(false);
      console.log('[API] Connected — scores received:', predictions.length, 'slots');
      console.log('[MODELS] slot scores (LR / XGB / NN):');
      predictions.forEach((p) => {
        const lr  = (p.lr_probability  * 100).toFixed(1);
        const xgb = (p.xgb_probability * 100).toFixed(1);
        const nn  = (p.nn_probability  * 100).toFixed(1);
        const time = new Date(p.slot).toTimeString().slice(0, 5);
        console.log(`  ${time}  LR: ${lr.padStart(5)}%  XGB: ${xgb.padStart(5)}%  NN: ${nn.padStart(5)}%`);
      });
      await AsyncStorage.setItem(cacheKey, JSON.stringify(predictions));
    } catch (err) {
      console.warn('[API] Failed to reach backend:', err instanceof Error ? err.message : String(err));
      console.warn('[API] Using cached scores (stale)');
      setApiStale(true);
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        setScores(JSON.parse(cached) as SlotPrediction[]);
      }
    }
  }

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

  function handlePrayerOverrideSave(overrides: Partial<PrayerTimes>): void {
    if (prayerTimes) {
      setPrayerTimes({ ...prayerTimes, ...overrides });
    }
    setPrayerOverrideVisible(false);
  }

  useEffect(() => {
    async function init(): Promise<void> {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setOnboardingVisible(true);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;

      const [prayerResult, weatherResult, healthResult] = await Promise.allSettled([
        fetchPrayerTimes(latitude, longitude),
        fetchWeather(latitude, longitude),
        fetchHealthData(),
      ]);

      if (prayerResult.status === 'fulfilled') {
        setPrayerTimes(prayerResult.value);
      }

      const weather = weatherResult.status === 'fulfilled' ? weatherResult.value : null;
      const health  = healthResult.status === 'fulfilled' ? healthResult.value : null;

      if (healthResult.status === 'rejected') {
        setHealthDenied(true);
      }

      const today = dayjs().format('YYYY-MM-DD');
      if (dailyInputs?.date === today) {
        const ctx: AppDataContext = {
          prayerTimes: prayerResult.status === 'fulfilled' ? prayerResult.value : null,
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
  // Derive dial scores from the active model
  // ---------------------------------------------------------------------------
  const dialScores: number[] = scores.map((s) => getModelScore(s, activeModel));

  // Best slot = highest scoring segment
  const bestSlotIndex: number | null =
    dialScores.length > 0
      ? dialScores.reduce((best, score, i) => (score > dialScores[best] ? i : best), 0)
      : null;

  const selectedScore = selectedSlot !== null ? dialScores[selectedSlot] ?? 0 : 0;
  const selectedHour  = selectedSlot !== null ? slotIndexToHour(selectedSlot) : 0;
  const selectedSummary =
    selectedSlot !== null ? generateSlotSummary(selectedScore, selectedHour) : '';

  return (
    <BottomSheetModalProvider>
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* ── Header ──────────────────────────────────── */}
          <View style={styles.header}>
            <View>
              <Text style={styles.appTitle}>TRAIN TIME</Text>
              <Text style={styles.dateText}>{dayjs().format('ddd, D MMM')}</Text>
            </View>
            <Pressable
              testID="prayer-override-btn"
              style={styles.prayerBtn}
              onPress={() => setPrayerOverrideVisible(true)}
            >
              <Text style={styles.prayerBtnLabel}>PRAYER</Text>
              <Text style={styles.prayerBtnSub}>Edit times</Text>
            </Pressable>
          </View>

          {/* ── Stale data banner ────────────────────────── */}
          {apiStale && (
            <View style={styles.staleBanner} testID="stale-banner">
              <Text style={styles.staleBannerText}>
                Cached scores — check your connection
              </Text>
            </View>
          )}

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* ── Model switcher ───────────────────────────── */}
            <View style={styles.modelSwitcher}>
              {MODEL_ORDER.map((key) => (
                <Pressable
                  key={key}
                  style={[
                    styles.modelTab,
                    activeModel === key && styles.modelTabActive,
                  ]}
                  onPress={() => {
                    setActiveModel(key);
                    setSelectedSlot(null);
                  }}
                >
                  <Text
                    style={[
                      styles.modelTabText,
                      activeModel === key && styles.modelTabTextActive,
                    ]}
                  >
                    {MODEL_LABELS[key]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* ── SunDial ──────────────────────────────────── */}
            <View style={styles.dialContainer}>
              <SunDial
                scores={dialScores}
                prayerTimes={prayerTimes}
                healthDenied={healthDenied}
                selectedSlot={selectedSlot}
                onSlotPress={(index: number) =>
                  setSelectedSlot((prev) => (prev === index ? null : index))
                }
                bestSlotIndex={bestSlotIndex}
                modelLabel={MODEL_LABELS[activeModel]}
              />
            </View>

            {/* ── Slot card ────────────────────────────────── */}
            {selectedSlot !== null && (
              <SlotCard
                score={selectedScore}
                summary={selectedSummary}
                hour={selectedHour}
                onDismiss={() => setSelectedSlot(null)}
              />
            )}
          </ScrollView>
        </SafeAreaView>

        {/* ── Overlays ─────────────────────────────────── */}
        <OnboardingSheet
          visible={onboardingVisible}
          onSubmit={handleOnboardingSubmit}
        />

        {prayerOverrideVisible && prayerTimes && (
          <PrayerOverride
            prayerTimes={prayerTimes}
            onSave={handlePrayerOverrideSave}
            onDismiss={() => setPrayerOverrideVisible(false)}
          />
        )}
      </View>
    </BottomSheetModalProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08080F',
  },
  safeArea: {
    flex: 1,
  },

  // ── Header ────────────────────────────────────────
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  appTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2.5,
  },
  dateText: {
    color: '#3A3A5C',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  prayerBtn: {
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E1E3A',
    backgroundColor: '#0F0F1E',
  },
  prayerBtnLabel: {
    color: '#C9A84C',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  prayerBtnSub: {
    color: '#3A3A5C',
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },

  // ── Stale banner ──────────────────────────────────
  staleBanner: {
    backgroundColor: '#1A1000',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#3A2800',
    paddingVertical: 7,
    paddingHorizontal: 20,
  },
  staleBannerText: {
    color: '#8B6914',
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.3,
  },

  // ── Scroll ────────────────────────────────────────
  scrollContent: {
    paddingBottom: 40,
    alignItems: 'center',
  },

  // ── Model switcher ────────────────────────────────
  modelSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#0F0F1E',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1A1A2E',
    padding: 3,
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 20,
    alignSelf: 'stretch',
  },
  modelTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  modelTabActive: {
    backgroundColor: '#1A1A32',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  modelTabText: {
    color: '#3A3A5C',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  modelTabTextActive: {
    color: '#C9A84C',
  },

  // ── Dial wrapper ──────────────────────────────────
  dialContainer: {
    width: 400,
    height: 400,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
