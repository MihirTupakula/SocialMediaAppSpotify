import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  SharedValue,
} from 'react-native-reanimated';
import { WHEEL_CONFIG } from './wheelConfig';

interface RotationIndicatorsProps {
  scale: SharedValue<number>;
  wheelSize: number;
}

/**
 * Rotation Indicators - 4 arc segments at cardinal directions
 * 
 * These indicators light up during rotation to provide visual feedback.
 * Opacity fades from 20% (idle) to 60% (active) based on wheel scale.
 */
export function RotationIndicators({ scale, wheelSize }: RotationIndicatorsProps) {
  
  const indicatorOpacity = useAnimatedStyle(() => {
    return {
      opacity: interpolate(
        scale.value,
        [WHEEL_CONFIG.idleScale, WHEEL_CONFIG.activeScale],
        [WHEEL_CONFIG.indicatorIdleOpacity, WHEEL_CONFIG.indicatorActiveOpacity],
        Extrapolate.CLAMP
      ),
    };
  });
  
  return (
    <>
      {/* Top Indicator (0°) */}
      <Animated.View 
        style={[
          styles.indicator,
          styles.indicatorTop,
          indicatorOpacity,
          { left: wheelSize / 2 - WHEEL_CONFIG.indicatorWidth / 2 }
        ]} 
      />
      
      {/* Right Indicator (90°) */}
      <Animated.View 
        style={[
          styles.indicator,
          styles.indicatorRight,
          indicatorOpacity,
          { top: wheelSize / 2 - WHEEL_CONFIG.indicatorHeight / 2 }
        ]} 
      />
      
      {/* Bottom Indicator (180°) */}
      <Animated.View 
        style={[
          styles.indicator,
          styles.indicatorBottom,
          indicatorOpacity,
          { left: wheelSize / 2 - WHEEL_CONFIG.indicatorWidth / 2 }
        ]} 
      />
      
      {/* Left Indicator (270°) */}
      <Animated.View 
        style={[
          styles.indicator,
          styles.indicatorLeft,
          indicatorOpacity,
          { top: wheelSize / 2 - WHEEL_CONFIG.indicatorHeight / 2 }
        ]} 
      />
    </>
  );
}

const styles = StyleSheet.create({
  indicator: {
    position: 'absolute',
    width: WHEEL_CONFIG.indicatorWidth,
    height: WHEEL_CONFIG.indicatorHeight,
    backgroundColor: '#FFFFFF',
    borderRadius: WHEEL_CONFIG.indicatorWidth / 2,
  },
  indicatorTop: {
    top: 15,
  },
  indicatorRight: {
    right: 15,
    transform: [{ rotate: '90deg' }],
  },
  indicatorBottom: {
    bottom: 15,
  },
  indicatorLeft: {
    left: 15,
    transform: [{ rotate: '90deg' }],
  },
});

