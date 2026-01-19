import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  SharedValue,
} from 'react-native-reanimated';
import { WHEEL_CONFIG } from './wheelConfig';

interface RotationTrailProps {
  rotation: SharedValue<number>;
  wheelSize: number;
}

/**
 * Rotation Trail - Animated arc that follows rotation direction
 * 
 * Provides subtle visual feedback showing the direction and magnitude of rotation.
 * Opacity based on rotation magnitude.
 */
export function RotationTrail({ rotation, wheelSize }: RotationTrailProps) {
  
  const trailStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { rotate: `${rotation.value}deg` },
      ],
      opacity: interpolate(
        Math.abs(rotation.value),
        [0, 45],
        [0, 0.6],
        Extrapolate.CLAMP
      ),
    };
  });
  
  return (
    <Animated.View style={[styles.trailContainer, trailStyle, { width: wheelSize, height: wheelSize }]}>
      <View style={styles.trailArc} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  trailContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trailArc: {
    position: 'absolute',
    top: 5,
    width: 6,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
  },
});

