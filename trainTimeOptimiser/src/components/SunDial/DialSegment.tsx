/**
 * DialSegment — single arc segment of the SunDial.
 *
 * Returns native SVG elements (G + Path) so it can be composed directly
 * inside the parent <Svg> container. Do NOT wrap in View or Pressable.
 * Press events are handled via Path's onPress prop (react-native-svg).
 */
import React from 'react';
import { G, Path } from 'react-native-svg';
import { getDialColor } from '../../utils/dialColors';

interface DialSegmentProps {
  pathD: string;
  score: number;
  selected?: boolean;
  dimmed?: boolean;
  onPress?: () => void;
  testID?: string;
}

export function DialSegment({
  pathD,
  score,
  selected = false,
  dimmed = false,
  onPress,
  testID,
}: DialSegmentProps): React.ReactElement {
  const color = getDialColor(score);
  const opacity = dimmed ? 0.18 : selected ? 1 : 0.9;
  const stroke = selected ? 'rgba(255,255,255,0.65)' : '#08080F';
  const strokeWidth = selected ? 2.5 : 0.8;

  return (
    <G opacity={opacity} testID={testID}>
      <Path
        d={pathD}
        fill={color}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        onPress={onPress}
      />
      {/* Glow overlay on selected */}
      {selected && (
        <Path
          d={pathD}
          fill="rgba(255,255,255,0.12)"
          stroke="none"
          onPress={onPress}
        />
      )}
    </G>
  );
}

export default DialSegment;
