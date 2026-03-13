/**
 * Minimal Reanimated mock for Jest — avoids native worklets module.
 */
import React from 'react';
import { View, Animated as RNAnimated } from 'react-native';

const useSharedValue = (init: number) => ({ value: init });
const useAnimatedStyle = (fn: () => object) => fn();
const useAnimatedProps = (fn: () => object) => fn();
const withTiming = (toValue: number, _opts?: object) => toValue;
const withSpring = (toValue: number, _opts?: object) => toValue;
const withRepeat = (animation: unknown) => animation;
const withSequence = (..._args: unknown[]) => 0;

function createAnimatedComponent<T extends object>(Component: React.ComponentType<T>) {
  return Component;
}

const AnimatedView = View;

const Animated = {
  View: AnimatedView,
  createAnimatedComponent,
};

export {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  createAnimatedComponent,
};

export default Animated;
