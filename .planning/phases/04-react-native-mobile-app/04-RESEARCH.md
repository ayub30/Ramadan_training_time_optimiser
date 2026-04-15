# Phase 4: React Native Mobile App - Research

**Researched:** 2026-03-12
**Domain:** Expo (React Native) — iOS-first mobile app with HealthKit, SVG dial UI, prayer times, weather, and FastAPI integration
**Confidence:** MEDIUM-HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- iOS-first (Android deferred)
- Single-screen app — full-circle sun dial IS the home screen (no separate input/results screens)
- All 14 features auto-inferred from device/APIs — NO manual sliders
- Two manual inputs only: `suhoor_carb` and `water_intake` (overnight), collected via bottom sheet on daily open
- Prayer times via Aladhan API (GPS location), user can override per prayer
- XGBoost is default scoring model; controlled by `ACTIVE_MODEL: 'xgb' | 'lr' | 'average'` constant, NOT a UI toggle
- Ambient temperature via WeatherKit / device location
- App makes ~24 POST `/recommend` requests at load (one per 30-min slot, 6am–6pm)
- Backend URL via `EXPO_PUBLIC_API_URL` in `.env.local` / `.env.production`
- Error states: dimmed slots for HealthKit denied; stale cache indicator for API unreachable
- No silent defaults — user always knows if data is estimated or missing
- Design: ui-ux-pro-max skill; Ramadan/prayer time context — calm, considered aesthetic
- All 14 features required in every request — no optional fields, no server-side defaults
- API response shape: `{ lr_probability: float, xgb_probability: float }` flat, 4 decimal places
- Feature names from `ml/constants.py` FEATURES tuple — must match exactly

### Claude's Discretion
- Exact hydration interpolation formula (`water_last_4h` from overnight total)
- Natural language summary generation logic
- Dial interaction animation (tap vs drag)
- Color scheme and prayer time marker styling
- Stale cache duration before re-fetch

### Deferred Ideas (OUT OF SCOPE)
- History / trend view
- Push notifications
- `/recommend-batch` API endpoint
- Android support
- Sharing dial screenshot
</user_constraints>

---

<phase_requirements>
## Phase Requirements

> Note: REQUIREMENTS.md REQ-U1–U5 describe the original slider/dual-bar design. CONTEXT.md supersedes these with the sun-dial architecture. The table below maps each REQ to its equivalent in the final design.

| ID | Original Description | Superseded By (CONTEXT.md) | Research Support |
|----|---------------------|---------------------------|-----------------|
| REQ-U1 | Input screen with sliders for each feature | Bottom sheet with 2 inputs (suhoor carbs + overnight water) on daily open | `@gorhom/bottom-sheet` v5 + controlled TextInput/Slider |
| REQ-U2 | Results screen with dual probability bars | Sun-dial with per-slot XGBoost scores; ACTIVE_MODEL constant selects model | SVG dial via `react-native-svg` + Reanimated |
| REQ-U3 | Color-coded probability display (green/yellow/red) | Dial arc segments or slot markers colored by score threshold | SVG fill/stroke colors driven by score value |
| REQ-U4 | Navigation between input and results screens | Single screen; bottom sheet overlays dial; summary card below on tap | No navigation library needed — Expo single-screen |
| REQ-U5 | Error handling with user-friendly messages | Dimmed slots (HealthKit denied), stale cache banner (API unreachable) | Zustand state flags + conditional SVG opacity |
</phase_requirements>

---

## Summary

Phase 4 builds an iOS-first Expo (TypeScript) app centered on a full-circle SVG sun dial. The dial shows XGBoost workout-quality scores for every 30-minute slot from 6am to 6pm, with prayer times and top-3 windows pinned as markers. All 14 model features are auto-collected from Apple HealthKit (sleep, steps), device clock (hour encoding, Ramadan day), Aladhan prayer-times API (fasting hours), OpenWeatherMap or WeatherKit (ambient temp), and a daily bottom-sheet capture of two manual values.

The core technical challenge is native module support: HealthKit requires `expo-dev-client` + `npx expo prebuild` (not Expo Go). The SVG dial is built with `react-native-svg` animated via `react-native-reanimated` v3. State and caching use Zustand + MMKV for sync storage. The Aladhan API handles prayer times. OpenWeatherMap (free tier) handles ambient temperature; WeatherKit is Apple-native and requires a paid Apple Developer account and a server-side proxy — OpenWeatherMap is the practical fallback.

**Primary recommendation:** Scaffold with `create-expo-app --template blank-typescript`, add `expo-dev-client`, run `expo prebuild` to eject iOS native layer, then build feature by feature using the libraries below.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| expo | SDK 52 | Managed workflow base | Current stable; SDK 53 in preview |
| expo-dev-client | ^4.x | Custom dev client for native modules | Required for HealthKit; Expo Go cannot run native modules |
| react-native-health | ^1.x | Apple HealthKit — sleep, steps | Most-used HealthKit bridge for RN; has official Expo plugin |
| react-native-svg | ^15.x | SVG rendering for dial | First-party Expo SDK package; required for custom dial |
| react-native-reanimated | ^3.x | Animations for dial arcs and transitions | Expo SDK first-party; worklet-based, 60fps on UI thread |
| react-native-gesture-handler | ^2.x | Tap/pan gestures on dial | Pairs with Reanimated v3; required by bottom-sheet |
| @gorhom/bottom-sheet | ^5.x | Daily onboarding bottom sheet (suhoor + water) | De-facto standard; v5 targets Reanimated v3 |
| zustand | ^5.x | Global state (scores, prayer times, health data) | Minimal boilerplate; middleware ecosystem |
| react-native-mmkv | ^3.x | Sync key-value cache for scores and prayer times | 30× faster than AsyncStorage; Expo-compatible |
| expo-location | ^17.x | GPS coords for prayer times + weather | First-party Expo SDK |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| expo-constants | ^16.x | Read `EXPO_PUBLIC_API_URL` at runtime | Env var access |
| @react-native-async-storage/async-storage | ^2.x | Fallback storage for simple prefs | Only if MMKV unavailable (simulator edge cases) |
| dayjs | ^1.x | Date arithmetic (Ramadan day, slot times) | Tiny, tree-shakeable; better than date-fns for mobile |
| openweathermap REST API | free tier | Ambient temperature | WeatherKit requires Apple Developer paid account + server proxy; OWM is free and direct |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| react-native-health | react-native-healthkit (kingstinct) | kingstinct has better TypeScript types but smaller community; both require dev client |
| OpenWeatherMap | WeatherKit | WeatherKit = Apple-only, needs server-side JWT proxy; OWM is simpler for MVP |
| MMKV | AsyncStorage | AsyncStorage is async and slower; MMKV is sync and 30× faster |
| Zustand | Redux Toolkit | Redux has more boilerplate; Zustand sufficient for this app's scope |

### Installation
```bash
npx create-expo-app@latest mobile --template blank-typescript
cd mobile
npx expo install expo-dev-client react-native-health react-native-svg \
  react-native-reanimated react-native-gesture-handler \
  @gorhom/bottom-sheet zustand react-native-mmkv \
  expo-location expo-constants dayjs
npx expo prebuild --platform ios
```

---

## Architecture Patterns

### Recommended Project Structure
```
mobile/
├── app/                    # Expo Router entry (or App.tsx if no router needed)
│   └── index.tsx           # Single screen — dial home
├── src/
│   ├── components/
│   │   ├── SunDial/        # SVG dial + arc segments + markers
│   │   ├── SlotCard/       # Summary card shown on slot tap
│   │   ├── PrayerMarker/   # Prayer time pin on dial ring
│   │   └── OnboardingSheet/ # @gorhom bottom sheet for daily inputs
│   ├── services/
│   │   ├── healthkit.ts    # HealthKit queries (sleep, steps)
│   │   ├── prayerTimes.ts  # Aladhan API fetch + local override
│   │   ├── weather.ts      # OpenWeatherMap fetch
│   │   ├── recommend.ts    # POST /recommend per slot
│   │   └── featureBuilder.ts # Assembles all 14 features for a given slot time
│   ├── store/
│   │   ├── appStore.ts     # Zustand store (scores, prayerTimes, dailyInputs, errors)
│   │   └── persist.ts      # MMKV persistence adapter
│   ├── constants/
│   │   ├── features.ts     # FEATURES tuple (mirrors ml/constants.py exactly)
│   │   ├── model.ts        # ACTIVE_MODEL constant
│   │   └── ramadan.ts      # RAMADAN_START_DATE
│   └── utils/
│       ├── timeSlots.ts    # Generate 6am–6pm 30-min slots
│       ├── hydration.ts    # water_last_4h interpolation formula
│       └── dialGeometry.ts # Polar coordinate helpers for SVG
└── app.json                # Expo config with HealthKit plugin
```

### Pattern 1: Feature Builder per Slot
**What:** For each of the 24 time slots, construct a fresh immutable feature object using device clock + pre-fetched HealthKit/weather/prayer data.
**When to use:** At app load after all data sources resolve; re-run if user overrides a prayer time.
```typescript
// Immutable: returns new object each call, never mutates
function buildFeatures(slot: Date, ctx: DataContext): FeaturePayload {
  const hour = slot.getHours() + slot.getMinutes() / 60;
  return {
    hour_sin: Math.sin((2 * Math.PI * hour) / 24),
    hour_cos: Math.cos((2 * Math.PI * hour) / 24),
    sleep_duration: ctx.health.sleepDuration,
    sleep_debt: ctx.health.sleepDebt,
    sleep_consistency: ctx.health.sleepConsistency,
    steps_total: ctx.health.stepsTotal,
    steps_last_3h: ctx.health.stepsLast3h(slot),
    ambient_temp: ctx.weather.tempC,
    is_ramadan: ctx.ramadan.isRamadan ? 1 : 0,
    ramadan_day: ctx.ramadan.day,
    fasting_hours: ctx.prayer.fastingHours,
    water_last_4h: interpolateWaterLast4h(ctx.dailyInputs.waterIntake, slot, ctx.prayer),
    suhoor_carb: ctx.dailyInputs.suhoorCarb,
    water_intake: ctx.dailyInputs.waterIntake,
    duration_min: 45,
  };
}
```

### Pattern 2: Parallel Slot Scoring
**What:** Fire all 24 `/recommend` requests concurrently with `Promise.all`, not sequentially.
**When to use:** App load, after feature objects are built.
```typescript
// Source: MDN Promise.all pattern
const scores = await Promise.all(
  slots.map(slot => recommendService.predict(buildFeatures(slot, ctx)))
);
// scores[i] = { lr_probability: number, xgb_probability: number }
```

### Pattern 3: SVG Dial with Reanimated
**What:** Polar-coordinate arc segments per slot; `useAnimatedProps` drives `strokeDashoffset` for load animation.
**When to use:** Dial render; tap-to-highlight uses shared value toggled on press.

### Pattern 4: Daily Onboarding Sheet
**What:** `@gorhom/bottom-sheet` shown on first open of each calendar day; dismissed after both inputs confirmed; values written to MMKV with date key.
**When to use:** `useEffect` checks MMKV for today's date key; if absent, opens sheet.

### Anti-Patterns to Avoid
- **Expo Go for development:** HealthKit is a native module — always use `expo-dev-client` + physical iPhone.
- **Sequential `/recommend` calls:** 24 sequential requests will stall the UI for several seconds — use `Promise.all`.
- **Mutating feature objects:** Build a new object per slot; never reuse and patch.
- **Hardcoding feature names:** Feature names must mirror `ml/constants.py` FEATURES tuple exactly — import from `constants/features.ts`.
- **Skipping `expo prebuild`:** Without prebuild, HealthKit plugin cannot inject `NSHealthShareUsageDescription` into `Info.plist`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| iOS health data access | Custom NativeModule bridge | react-native-health | HealthKit entitlements, permission flows, type mappings are complex |
| Bottom sheet with snap points | Custom modal + PanResponder | @gorhom/bottom-sheet | Keyboard avoidance, gesture conflicts, and backdrop handling are subtle |
| SVG arc animation | Manual requestAnimationFrame | react-native-reanimated useAnimatedProps | Worklet runs on UI thread; avoids JS bridge jank |
| Key-value persistence | Custom file I/O | react-native-mmkv | MMKV handles sync writes, encryption, and large payloads correctly |
| Prayer time calculation | Custom astronomical formula | Aladhan API | Dozens of calculation methods (MWL, ISNA, etc.) — API handles all correctly |

**Key insight:** HealthKit, gesture-driven animations, and prayer-time math all have deep edge cases. Delegate to proven libraries.

---

## Common Pitfalls

### Pitfall 1: HealthKit on Simulator
**What goes wrong:** `react-native-health` queries return empty arrays on the iOS Simulator — no Health data exists.
**Why it happens:** HealthKit is not available on simulators.
**How to avoid:** Always test HealthKit flows on a physical device. Use mock data in the Zustand store for simulator builds (controlled by `__DEV__` flag).
**Warning signs:** Empty sleep/steps arrays with no error thrown.

### Pitfall 2: expo prebuild overwrites native files
**What goes wrong:** Running `expo prebuild` again after manual edits to `ios/` deletes custom Info.plist entries.
**Why it happens:** Prebuild is designed to regenerate from `app.json`; it treats `ios/` as generated.
**How to avoid:** Put all native config in `app.json` plugins (e.g., `react-native-health` Expo plugin). Never hand-edit `ios/` files.

### Pitfall 3: Aladhan API rate limiting / offline
**What goes wrong:** Prayer times unavailable at app open.
**Why it happens:** Network unavailable or API quota hit.
**How to avoid:** Cache today's prayer times in MMKV on first successful fetch. Serve from cache on subsequent loads; show stale indicator if cache > 24h old.

### Pitfall 4: FEATURES tuple order mismatch
**What goes wrong:** API returns wrong predictions silently — features sent in wrong order.
**Why it happens:** `api/schemas.py` and `ml/constants.py` define a strict column order.
**How to avoid:** `constants/features.ts` must be the single source of truth, copied verbatim from `ml/constants.py`. `featureBuilder.ts` constructs the payload object with keys from this constant, and the service layer serialises in FEATURES order.

### Pitfall 5: Bottom sheet z-order issues with Expo Router
**What goes wrong:** Bottom sheet renders behind other UI elements or doesn't overlay correctly.
**Why it happens:** `@gorhom/bottom-sheet` requires `GestureHandlerRootView` at the app root and a `BottomSheetModalProvider`.
**How to avoid:** Wrap root in `GestureHandlerRootView` and `BottomSheetModalProvider` before any screen content.

---

## Code Examples

### HealthKit Sleep Query
```typescript
// Source: github.com/agencyenterprise/react-native-health docs
import AppleHealthKit, { HealthValue } from 'react-native-health';

const PERMISSIONS = {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.SleepAnalysis,
      AppleHealthKit.Constants.Permissions.StepCount,
    ],
    write: [],
  },
};

AppleHealthKit.initHealthKit(PERMISSIONS, (err) => {
  if (err) return; // handle denied
  AppleHealthKit.getSleepSamples(
    { startDate: startOfLastNight.toISOString() },
    (err: string, results: HealthValue[]) => { /* process */ }
  );
});
```

### Aladhan API Fetch
```typescript
// Source: aladhan.com/prayer-times-api
async function fetchPrayerTimes(lat: number, lon: number): Promise<PrayerTimes> {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=2`;
  const res = await fetch(url);
  const json = await res.json();
  return json.data.timings; // { Fajr, Dhuhr, Asr, Maghrib, Isha, ... }
}
```

### Zustand Store with MMKV Persistence
```typescript
// Source: react-native-mmkv docs + zustand docs
import { MMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const storage = new MMKV();
const mmkvStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
};

export const useAppStore = create(
  persist(
    (set) => ({
      scores: [] as SlotScore[],
      prayerTimes: null as PrayerTimes | null,
      setScores: (scores: SlotScore[]) => set({ scores }),
    }),
    { name: 'app-store', storage: createJSONStorage(() => mmkvStorage) }
  )
);
```

### SVG Arc Segment (single slot)
```typescript
// Source: react-native-svg docs + Reanimated useAnimatedProps
import { Path, Svg } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);

function DialSegment({ score, pathD }: { score: number; pathD: string }) {
  const opacity = useSharedValue(0);
  opacity.value = withTiming(1, { duration: 400 });
  const animatedProps = useAnimatedProps(() => ({ opacity: opacity.value }));
  const color = score >= 0.7 ? '#4CAF50' : score >= 0.4 ? '#FFC107' : '#F44336';
  return <AnimatedPath animatedProps={animatedProps} d={pathD} fill={color} />;
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Expo Go for all development | expo-dev-client for native modules | SDK 44+ | Must build custom dev client for HealthKit |
| Reanimated v1 (JS thread) | Reanimated v3 (worklets, UI thread) | 2022 | No-jank 60fps animations; useAnimatedProps API |
| @gorhom/bottom-sheet v4 (Reanimated v2) | v5 (Reanimated v3) | 2024 | Must pair versions correctly |
| AsyncStorage | MMKV | 2022+ | Sync reads, 30× faster |

**Deprecated/outdated:**
- `react-native-apple-healthkit` (npm): unmaintained since 2019 — use `react-native-health` instead.
- Reanimated v1/v2 `useAnimatedGestureHandler`: deprecated in v3 — use `Gesture.Tap()` from `react-native-gesture-handler` v2.

---

## Open Questions

1. **WeatherKit vs OpenWeatherMap**
   - What we know: WeatherKit requires Apple Developer paid account and a server-side JWT proxy; OpenWeatherMap free tier gives current temperature with a simple REST call.
   - What's unclear: Whether WeatherKit can be called directly from the device without a proxy in 2026.
   - Recommendation: Use OpenWeatherMap for Phase 4. WeatherKit can be added in a future phase if needed.

2. **Batching 24 API requests**
   - What we know: CONTEXT.md defers `/recommend-batch` to Phase 5. 24 parallel requests with `Promise.all` may be acceptable for a local/LAN backend.
   - What's unclear: Latency profile when backend is on a remote server.
   - Recommendation: Implement `Promise.all` in Phase 4; add batch endpoint in Phase 5 if latency proves problematic.

3. **`water_last_4h` interpolation formula**
   - What we know: This is marked as Claude's discretion. Overnight water is entered as a total; we need to distribute it across slots.
   - Recommendation: Simple linear decay: for slot at time T hours after Maghrib, `water_last_4h = waterIntake * min(4, T) / max(fastingHours, 4)`, clamped to `[0, waterIntake]`.

---

## Validation Architecture

> `workflow.nyquist_validation` not set to false — section included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest + React Native Testing Library (via `@testing-library/react-native`) |
| Config file | `jest.config.js` (Wave 0 — does not exist yet) |
| Quick run command | `npx jest --testPathPattern=src/` |
| Full suite command | `npx jest --coverage` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REQ-U1 | Bottom sheet renders on first daily open; accepts suhoor_carb and water_intake | unit | `npx jest --testPathPattern=OnboardingSheet` | Wave 0 |
| REQ-U2 | Dial renders 24 segments with correct score-driven colors | unit | `npx jest --testPathPattern=SunDial` | Wave 0 |
| REQ-U3 | Score >= 0.7 → green, 0.4–0.7 → yellow, < 0.4 → red | unit | `npx jest --testPathPattern=dialColors` | Wave 0 |
| REQ-U4 | Tapping a slot opens summary card; dismissing it returns to dial | unit | `npx jest --testPathPattern=SlotCard` | Wave 0 |
| REQ-U5 | HealthKit denied → dimmed slots; API unreachable → stale banner | unit | `npx jest --testPathPattern=errorStates` | Wave 0 |

> Note: HealthKit and native module calls must be mocked in Jest. Real device testing is manual-only for HealthKit flows.

### Sampling Rate
- **Per task commit:** `npx jest --testPathPattern=src/ --passWithNoTests`
- **Per wave merge:** `npx jest --coverage`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `mobile/jest.config.js` — Jest config with React Native preset and module name mapper
- [ ] `mobile/src/__mocks__/react-native-health.ts` — mock for HealthKit
- [ ] `mobile/src/__mocks__/react-native-mmkv.ts` — mock for MMKV
- [ ] `mobile/src/__tests__/featureBuilder.test.ts` — covers REQ-U1 (feature assembly)
- [ ] `mobile/src/__tests__/dialColors.test.ts` — covers REQ-U3
- [ ] Framework install: `npx expo install jest-expo @testing-library/react-native` if not present

---

## Sources

### Primary (HIGH confidence)
- [Expo SDK docs](https://docs.expo.dev/) — SDK 52 TypeScript setup, expo-dev-client, expo-location
- [react-native-health GitHub](https://github.com/agencyenterprise/react-native-health) — HealthKit API, Expo plugin config
- [react-native-svg Expo docs](https://docs.expo.dev/versions/latest/sdk/svg/) — SVG rendering
- [Reanimated v3 docs](https://docs.swmansion.com/react-native-reanimated/) — useAnimatedProps, worklets
- [gorhom/bottom-sheet](https://gorhom.dev/react-native-bottom-sheet/) — v5 API, Expo integration
- [react-native-mmkv GitHub](https://github.com/mrousavy/react-native-mmkv) — MMKV storage API
- [Aladhan API](https://aladhan.com/prayer-times-api) — prayer times endpoint

### Secondary (MEDIUM confidence)
- [Expo + HealthKit integration guide](https://javascript.plainenglish.io/seamless-integration-of-apple-health-into-your-react-native-expo-app-7e9ecade0ae8) — verified against official react-native-health docs
- [MMKV + Zustand pattern](https://medium.com/@nithinpatelmlm/expo-react-native-easy-offline-first-setup-in-expo-using-mmkv-and-zustand-react-native-mmkv-and-68f662c6bc3f) — verified against zustand persist middleware docs

### Tertiary (LOW confidence)
- WeatherKit proxy requirement — inferred from Apple developer docs description; not directly verified for 2026

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries are official Expo SDK or well-maintained community packages verified against docs
- Architecture: HIGH — single-screen with SVG dial is straightforward; feature builder pattern aligns with existing immutability conventions
- HealthKit specifics: MEDIUM — custom dev client requirement is confirmed; permission edge cases on physical device are hard to fully document without running the app
- Pitfalls: MEDIUM — sourced from community reports and official docs; some pitfalls (e.g., simulator HealthKit) are well-known

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (30 days; Expo SDK and library versions are stable)
