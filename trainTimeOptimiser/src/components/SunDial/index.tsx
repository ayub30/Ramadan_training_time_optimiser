/**
 * SunDial — full-circle SVG clock-face dial showing 48 half-hour workout slots.
 *
 * Geometry: viewBox 0 0 360 360, center (180,180), outer r=158, inner r=98.
 * Clock face: midnight at top (270°), each slot spans 7.5° (360/48).
 * All segments rendered as native SVG elements inside one <Svg> container.
 * Prayer markers rendered as gold tick lines on the outer edge.
 *
 * Architecture note: DialSegment returns G+Path (SVG elements), NOT View/Pressable.
 * This is required for correct composition inside the parent <Svg>.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G, Line, Text as SvgText, Defs, RadialGradient, Stop } from 'react-native-svg';
import { polarToCartesian } from '../../utils/dialGeometry';
import { DialSegment } from './DialSegment';
import { PrayerMarker } from './PrayerMarker';

const CX = 180;
const CY = 180;
const OUTER_R = 158;
const INNER_R = 98;
const SLOT_DEG = 7.5; // 360 / 48
const START_DEG = 0;   // midnight at top (angleDeg=0 → top after -90 offset)
const GAP_DEG = 1.2; // visual gap between segments

interface PrayerTimes {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

interface SunDialProps {
  scores: number[];
  prayerTimes?: PrayerTimes | null;
  healthDenied: boolean;
  selectedSlot: number | null;
  onSlotPress: (index: number) => void;
  /** Best slot index (highest score) to display in center */
  bestSlotIndex?: number | null;
  modelLabel?: string;
}

/**
 * Build a donut-segment SVG path with a small gap on each side.
 * Outer arc forward, inner arc backward, closed.
 */
function segmentPath(index: number): string {
  const startDeg = START_DEG + index * SLOT_DEG + GAP_DEG / 2;
  const endDeg = startDeg + SLOT_DEG - GAP_DEG;
  const outerStart = polarToCartesian(CX, CY, OUTER_R, startDeg - 90);
  const outerEnd = polarToCartesian(CX, CY, OUTER_R, endDeg - 90);
  const innerStart = polarToCartesian(CX, CY, INNER_R, startDeg - 90);
  const innerEnd = polarToCartesian(CX, CY, INNER_R, endDeg - 90);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${OUTER_R} ${OUTER_R} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${INNER_R} ${INNER_R} 0 0 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

/**
 * Convert prayer time string "HH:MM" to dial angle.
 * Midnight → 270°, each hour → +15°.
 */
function prayerAngle(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  const hour = h + m / 60;
  return (hour / 24) * 360; // midnight=0°=top, 6am=90°=right, 12pm=180°=bottom
}

/** Format slot index as "HH:MM" (midnight base, 30min steps) */
function formatSlotHour(index: number): string {
  const totalMinutes = index * 30;
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Hour labels around the dial — angleDeg=0 → top, 90 → right, 180 → bottom, 270 → left */
const HOUR_LABELS = [
  { label: '12AM', angleDeg: 0   }, // top
  { label: '6AM',  angleDeg: 90  }, // right
  { label: '12PM', angleDeg: 180 }, // bottom
  { label: '6PM',  angleDeg: 270 }, // left
];

export function SunDial({
  scores,
  prayerTimes = null,
  healthDenied,
  selectedSlot,
  onSlotPress,
  bestSlotIndex = null,
  modelLabel = 'Ensemble',
}: SunDialProps): React.ReactElement {
  const prayerEntries = prayerTimes
    ? (Object.entries(prayerTimes) as [string, string][])
    : [];

  const bestTime =
    bestSlotIndex !== null ? formatSlotHour(bestSlotIndex) : '--:--';
  const bestScore =
    bestSlotIndex !== null && scores[bestSlotIndex] !== undefined
      ? Math.round(scores[bestSlotIndex] * 100)
      : null;

  return (
    <View style={styles.container}>
      <Svg width={400} height={400} viewBox="-20 -20 400 400">
        <Defs>
          {/* Subtle radial gradient for center well */}
          <RadialGradient
            id="centerGrad"
            cx="50%"
            cy="50%"
            r="50%"
            fx="50%"
            fy="50%"
          >
            <Stop offset="0%" stopColor="#1A1A32" stopOpacity="1" />
            <Stop offset="100%" stopColor="#0D0D1A" stopOpacity="1" />
          </RadialGradient>
        </Defs>

        {/* ── Outer decorative ring ─────────────────────────── */}
        <Circle cx={CX} cy={CY} r={OUTER_R + 14} fill="#13132A" />
        <Circle cx={CX} cy={CY} r={OUTER_R + 13} fill="none" stroke="#1E1E3A" strokeWidth={1} />

        {/* ── Dial background ring ──────────────────────────── */}
        <Circle cx={CX} cy={CY} r={OUTER_R} fill="#13132A" />

        {/* ── Hour tick marks ───────────────────────────────── */}
        {Array.from({ length: 48 }, (_, i) => {
          const angleDeg = START_DEG + i * SLOT_DEG;
          const isMajor = i % 8 === 0; // major tick every 4h
          const tickLen = isMajor ? 10 : 5;
          const inner = polarToCartesian(CX, CY, INNER_R - tickLen - 2, angleDeg - 90);
          const outer = polarToCartesian(CX, CY, INNER_R - 2, angleDeg - 90);
          return (
            <Line
              key={`tick-${i}`}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={isMajor ? '#2A2A4A' : '#1C1C30'}
              strokeWidth={isMajor ? 1.5 : 0.8}
              strokeLinecap="round"
            />
          );
        })}

        {/* ── Dial segments (all in one SVG — critical fix) ─── */}
        {scores.map((score, i) => (
          <DialSegment
            key={i}
            pathD={segmentPath(i)}
            score={score}
            selected={selectedSlot === i}
            dimmed={healthDenied}
            onPress={() => onSlotPress(i)}
            testID="dial-segment"
          />
        ))}

        {/* ── Prayer markers (outer ring ticks + labels) ────── */}
        {prayerEntries.map(([name, time]) => (
          <PrayerMarker
            key={name}
            name={name}
            angleDeg={prayerAngle(time)}
            cx={CX}
            cy={CY}
            r={OUTER_R}
          />
        ))}

        {/* ── Hour labels around dial ───────────────────────── */}
        {HOUR_LABELS.map(({ label, angleDeg }) => {
          const pos = polarToCartesian(CX, CY, OUTER_R + 22, angleDeg - 90);
          return (
            <SvgText
              key={label}
              x={pos.x}
              y={pos.y + 3}
              fill="#3A3A5C"
              fontSize={8}
              fontWeight="600"
              textAnchor="middle"
              letterSpacing={0.5}
            >
              {label}
            </SvgText>
          );
        })}

        {/* ── Center well ───────────────────────────────────── */}
        <Circle cx={CX} cy={CY} r={INNER_R - 1} fill="url(#centerGrad)" />
        <Circle cx={CX} cy={CY} r={INNER_R - 1} fill="none" stroke="#1E1E3A" strokeWidth={1} />

        {/* Center content */}
        {bestScore !== null ? (
          <G>
            {/* Model label */}
            <SvgText
              x={CX}
              y={CY - 34}
              fill="#3A3A5C"
              fontSize={8}
              fontWeight="700"
              textAnchor="middle"
              letterSpacing={1.5}
            >
              {modelLabel.toUpperCase()}
            </SvgText>
            {/* Score percentage */}
            <SvgText
              x={CX}
              y={CY - 6}
              fill="#FFFFFF"
              fontSize={32}
              fontWeight="700"
              textAnchor="middle"
            >
              {`${bestScore}%`}
            </SvgText>
            {/* Best slot label */}
            <SvgText
              x={CX}
              y={CY + 14}
              fill="#6B6B9A"
              fontSize={9}
              fontWeight="600"
              textAnchor="middle"
              letterSpacing={1}
            >
              BEST SLOT
            </SvgText>
            {/* Best slot time */}
            <SvgText
              x={CX}
              y={CY + 32}
              fill="#C9A84C"
              fontSize={15}
              fontWeight="700"
              textAnchor="middle"
              letterSpacing={1}
            >
              {bestTime}
            </SvgText>
          </G>
        ) : (
          <G>
            <SvgText
              x={CX}
              y={CY - 8}
              fill="#3A3A5C"
              fontSize={11}
              fontWeight="600"
              textAnchor="middle"
              letterSpacing={0.5}
            >
              Loading…
            </SvgText>
            <SvgText
              x={CX}
              y={CY + 12}
              fill="#252540"
              fontSize={8}
              textAnchor="middle"
            >
              Tap a segment
            </SvgText>
          </G>
        )}
      </Svg>

      {/* Health denied overlay — positioned over entire dial */}
      {healthDenied && (
        <View style={styles.dimmedOverlay} testID="sun-dial-dimmed">
          <View style={styles.dimmedBadge}>
            <Text style={styles.dimmedText}>Enable Health Access</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 400,
    height: 400,
  },
  dimmedOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8,8,15,0.72)',
    borderRadius: 180,
  },
  dimmedBadge: {
    backgroundColor: '#1A1A32',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#2A2A4A',
  },
  dimmedText: {
    color: '#8888BB',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});

export default SunDial;
