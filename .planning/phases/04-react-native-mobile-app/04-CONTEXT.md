# Phase 4: React Native Mobile App - Context

**Gathered:** 2026-03-12
**Status:** Ready for planning

<domain>
## Phase Boundary

Expo TypeScript mobile app (iOS-first) that auto-collects physiological data, takes two
manual inputs (suhoor carbs + overnight water), and displays a full-circle sun-dial UI
showing workout quality across the day with prayer times and top-3 windows pinned.
Model training, backend API, and historical tracking are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Data sourcing — all 14 features
Auto-inferred, no manual sliders:

| Feature | Source |
|---|---|
| `hour_sin`, `hour_cos` | Computed from device clock at each 30-min slot |
| `sleep_duration` | Apple Health (HKCategoryTypeIdentifierSleepAnalysis) |
| `sleep_debt` | Apple Health — rolling total from recent nights |
| `sleep_consistency` | Apple Health — variance in sleep start times |
| `steps_total` | Apple Health (HKQuantityTypeIdentifierStepCount) — today's total |
| `steps_last_3h` | Apple Health — steps in last 3 hours relative to each slot |
| `ambient_temp` | WeatherKit / device location |
| `is_ramadan` | Computed from `ramadan_day` |
| `ramadan_day` | Device date + known Ramadan start date |
| `fasting_hours` | Maghrib time − Fajr time (from prayer times API) |
| `water_last_4h` | Computed from overnight water intake + time of day model |
| `suhoor_carb` | **Manual input** — onboarding sheet, once per day |
| `water_intake` | **Manual input** — total water consumed Maghrib→Fajr |
| `duration_min` | Fixed at 45 min default (Claude's discretion — reasonable session length) |

### Manual inputs
- Two inputs only: suhoor carbs (meal quality score) and overnight water intake (litres)
- Collected via a bottom sheet onboarding flow when the app opens each day
- App uses these + time-of-day model to interpolate `water_last_4h` for each slot

### Prayer times
- Fetched automatically via location (GPS) + Aladhan API (or equivalent)
- User can manually override any prayer time if their masjid uses different times
- Times stored locally and refreshed daily

### Sun dial UI
- Full circle — 6am at top, 6pm at bottom (clock-face orientation)
- App computes XGBoost probability for every 30-min slot from 6am to 6pm
- Prayer times pinned as markers on the dial ring
- Top 3 XGBoost score slots pinned as highlight markers on the dial ring
- Tapping any slot on the dial shows a summary card with:
  - Score percentage (XGBoost probability by default)
  - Natural language summary: e.g. "82% — You'll be 11h fasted, well-rested (7.5h sleep), 4,200 steps in. Good conditions for a short session."

### Model used for scoring
- XGBoost (boosted tree) is the default model driving all dial scores
- A config constant `ACTIVE_MODEL: 'xgb' | 'lr' | 'average'` in a config file controls which model is used
- Switching models is a code-level change, not a UI toggle

### Navigation
- Single-screen app — the full-circle dial IS the home screen
- No separate input or results screens
- Onboarding bottom sheet pops up on first daily open (suhoor + water)
- Summary card appears overlaid/below dial when a time slot is tapped

### API & environment config
- Backend URL configured via `EXPO_PUBLIC_API_URL` in `.env.local` / `.env.production`
- Standard Expo public env variable pattern

### Error & fallback states
- Apple Health denied: affected dial slots shown dimmed with a prompt to grant access
- API unreachable: show last cached scores with a stale data indicator
- No silent defaults — user should always know if data is estimated or missing

### Design
- Use ui-ux-pro-max skill when building UI components
- Design should reflect the Ramadan/prayer time context — considered, calm aesthetic

### Claude's Discretion
- Exact hydration interpolation formula (`water_last_4h` from overnight total)
- Natural language summary generation logic
- Dial interaction animation (tap vs drag)
- Color scheme and prayer time marker styling
- Stale cache duration before re-fetch

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ml/constants.py` FEATURES tuple: defines exact order and names of all 14 features — API call must match this
- `api/schemas.py`: Pydantic models define the exact JSON shape the mobile app must POST
- Phase 3 API response: `{ lr_probability: float, xgb_probability: float }` — flat, 4 decimal places

### Established Patterns
- Immutability: feature dict constructed fresh per slot, never mutated
- No hardcoded values: feature names from constants, API URL from env
- All 14 features required in every request — no optional fields, no server-side defaults

### Integration Points
- POST `/recommend` with all 14 features → returns `{ lr_probability, xgb_probability }`
- App makes ~24 requests at load time (one per 30-min slot, 6am–6pm) to populate the dial
- Consider batching or a `/recommend-batch` endpoint if 24 sequential requests are too slow

</code_context>

<specifics>
## Specific Ideas

- The dial metaphor mirrors the sun's journey — reinforces the Ramadan/daylight fasting context
- Prayer times as anchors on the dial make the workout windows feel contextually meaningful
- Natural language summaries should feel like advice from a knowledgeable training partner, not a data dump

</specifics>

<deferred>
## Deferred Ideas

- History / trend view (past days' dial scores) — future phase
- Push notifications for "your best window is in 30 min" — future phase
- `/recommend-batch` API endpoint (batch all slots in one request) — consider in Phase 3 addendum or Phase 5
- Android support — Phase 4 is iOS-first
- Sharing dial screenshot — future phase

</deferred>

---

*Phase: 04-react-native-mobile-app*
*Context gathered: 2026-03-12*
