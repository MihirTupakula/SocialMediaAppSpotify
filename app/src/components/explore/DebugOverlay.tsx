import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  SharedValue,
} from 'react-native-reanimated';

interface DebugOverlayProps {
  rotation: SharedValue<number>;
  scale: SharedValue<number>;
  isActive: SharedValue<boolean>;
  currentVelocity?: SharedValue<number>;
  currentFPS?: SharedValue<number>;
}

/**
 * Debug Overlay - Real-time gesture data display
 * 
 * Shows rotation angle, scale, active state, velocity, and FPS.
 * Always visible for monitoring wheel performance.
 */
export function DebugOverlay({
  rotation,
  scale,
  isActive,
  currentVelocity,
  currentFPS,
}: DebugOverlayProps) {
  
  // Create derived text value for display
  const debugText = useDerivedValue(() => {
    const rotationStr = `Rotation: ${rotation.value.toFixed(1)}°`;
    const scaleStr = `Scale: ${scale.value.toFixed(2)}`;
    const activeStr = `Active: ${isActive.value ? 'YES' : 'NO'}`;
    const velocityStr = currentVelocity ? `Velocity: ${(currentVelocity.value * 1000).toFixed(1)}°/s` : '';
    const fpsStr = currentFPS ? `FPS: ${currentFPS.value.toFixed(1)}` : '';
    
    let text = `${rotationStr}\n${scaleStr}\n${activeStr}`;
    if (velocityStr) text += `\n${velocityStr}`;
    if (fpsStr) text += `\n${fpsStr}`;
    
    return text;
  });
  
  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: isActive.value ? 1 : 0.6,
    };
  });
  
  const animatedTextStyle = useAnimatedStyle(() => {
    return {
      // We can't dynamically set text in worklet, so we use the AnimatedText component
    };
  });
  
  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <Animated.Text style={styles.text}>
        Rotation: {rotation.value.toFixed(1)}°{'\n'}
        Scale: {scale.value.toFixed(2)}{'\n'}
        Active: {isActive.value ? 'YES' : 'NO'}
        {currentVelocity && `\nVelocity: ${(currentVelocity.value * 1000).toFixed(1)}°/s`}
        {currentFPS && `\nFPS: ${currentFPS.value.toFixed(1)}`}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: -100,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 180,
    alignItems: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'Courier',
    lineHeight: 14,
    textAlign: 'center',
  },
});

