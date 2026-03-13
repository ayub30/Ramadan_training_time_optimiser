/**
 * DialSegment — single animated arc segment of the SunDial.
 * Uses react-native-svg Path + react-native-reanimated for opacity animation.
 */
import React, { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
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
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(dimmed ? 0.25 : 1, { duration: 400 });
  }, [dimmed]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const color = getDialColor(score);
  const strokeWidth = selected ? 3 : 1;

  return (
    <Pressable
      onPress={onPress}
      accessibilityState={{ selected }}
      testID={testID}
    >
      <Animated.View style={animatedStyle}>
        <Svg width={320} height={320}>
          <Path
            d={pathD}
            fill={color}
            stroke={selected ? 'rgba(255,255,255,0.4)' : '#1A1A2E'}
            strokeWidth={strokeWidth}
            fillOpacity={selected ? 0.85 : 1}
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

export default DialSegment;
