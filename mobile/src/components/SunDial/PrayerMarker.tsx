/**
 * PrayerMarker — gold pin on the outer dial ring for each prayer time.
 */
import React from 'react';
import { G, Circle, Text } from 'react-native-svg';
import { polarToCartesian } from '../../utils/dialGeometry';

interface PrayerMarkerProps {
  name: string;
  angleDeg: number;
  cx: number;
  cy: number;
  r: number;
}

export function PrayerMarker({
  name,
  angleDeg,
  cx,
  cy,
  r,
}: PrayerMarkerProps): React.ReactElement {
  // Place marker on the outer edge of the ring
  const markerR = r + 10;
  const pos = polarToCartesian(cx, cy, markerR, angleDeg - 90);

  return (
    <G>
      <Circle
        cx={pos.x}
        cy={pos.y}
        r={5}
        fill="#C9A84C"
        testID={`prayer-marker-${name}`}
      />
      <Text
        x={pos.x}
        y={pos.y - 10}
        fill="#E8E8E8"
        fontSize={9}
        textAnchor="middle"
      >
        {name}
      </Text>
    </G>
  );
}

export default PrayerMarker;
