/**
 * SunDial — full-circle SVG clock-face dial showing 24 half-hour workout slots.
 *
 * Geometry: viewBox 0 0 320 320, center (160,160), outer r=140, inner r=90.
 * Clock face: 6am at top (270°), each slot spans 15° (360/24).
 * Prayer markers in gold (#C9A84C) on the outer ring.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { arcPath, polarToCartesian } from '../../utils/dialGeometry';
import { getDialColor } from '../../utils/dialColors';
import { DialSegment } from './DialSegment';
import { PrayerMarker } from './PrayerMarker';

const CX = 160;
const CY = 160;
const OUTER_R = 140;
const INNER_R = 90;
const SLOT_DEG = 15; // 360 / 24
const START_DEG = 270; // 6am at top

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
}

/**
 * Build a donut-segment SVG path for a given slot index.
 * Outer arc forward, inner arc backward, closed.
 */
function segmentPath(index: number): string {
  const startDeg = START_DEG + index * SLOT_DEG;
  const endDeg = startDeg + SLOT_DEG;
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
 * 6am → 270°, 18pm → 630° (270+360). Linear mapping over 12h window.
 */
function prayerAngle(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  const hour = h + m / 60;
  return 270 + ((hour - 6) / 12) * 360;
}

export function SunDial({
  scores,
  prayerTimes = null,
  healthDenied,
  selectedSlot,
  onSlotPress,
}: SunDialProps): React.ReactElement {
  const prayerEntries = prayerTimes
    ? (Object.entries(prayerTimes) as [string, string][])
    : [];

  return (
    <View style={styles.container}>
      <Svg width={320} height={320} viewBox="0 0 320 320">
        {/* Background ring */}
        <Path
          d={[
            `M ${CX} ${CY - OUTER_R}`,
            `A ${OUTER_R} ${OUTER_R} 0 1 1 ${CX - 0.01} ${CY - OUTER_R}`,
            'Z',
          ].join(' ')}
          fill="#1A1A2E"
        />

        {/* Dial segments */}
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

        {/* Prayer markers */}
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
      </Svg>

      {/* Dimmed overlay when health access denied */}
      {healthDenied && (
        <View style={styles.dimmedOverlay} testID="sun-dial-dimmed">
          <Text style={styles.dimmedText}>Enable Health Access</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmedOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  dimmedText: {
    color: '#E8E8E8',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default SunDial;
