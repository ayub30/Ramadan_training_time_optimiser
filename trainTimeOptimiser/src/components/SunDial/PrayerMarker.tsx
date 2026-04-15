/**
 * PrayerMarker — clean gold tick mark + label on the outer dial ring.
 * Replaces the old dot+text with a crisp radial tick line and angled label.
 */
import React from 'react';
import { G, Line, Text } from 'react-native-svg';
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
  // Tick starts just outside outer ring, extends further out
  const tickInner = polarToCartesian(cx, cy, r + 3, angleDeg - 90);
  const tickOuter = polarToCartesian(cx, cy, r + 16, angleDeg - 90);
  // Label placed beyond the tick
  const labelPos = polarToCartesian(cx, cy, r + 28, angleDeg - 90);

  return (
    <G testID={`prayer-marker-${name}`}>
      {/* Gold tick line */}
      <Line
        x1={tickInner.x}
        y1={tickInner.y}
        x2={tickOuter.x}
        y2={tickOuter.y}
        stroke="#C9A84C"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {/* Prayer name label */}
      <Text
        x={labelPos.x}
        y={labelPos.y + 3}
        fill="#C9A84C"
        fontSize={7.5}
        fontWeight="700"
        textAnchor="middle"
        letterSpacing={0.5}
      >
        {name.toUpperCase()}
      </Text>
    </G>
  );
}

export default PrayerMarker;
