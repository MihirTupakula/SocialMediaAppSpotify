import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
} from 'react-native-reanimated';
import { ClickWheelButton } from './ClickWheelButton';
import { useClickWheelGesture } from '../../hooks/useClickWheelGesture';
import { colors, borderRadius, borderWidth } from '../../theme';

interface ClickWheelProps {
  onRotate: (direction: 'clockwise' | 'counterclockwise') => void;
  onCenterPress: () => void;
  onTopPress: () => void;
  onRightPress: () => void;
  onBottomPress: () => void;
  centerIcon?: string;
  centerLabel?: string;
  topIcon?: string;
  topLabel?: string;
  rightIcon?: string;
  rightLabel?: string;
  bottomIcon?: string;
  bottomLabel?: string;
  disabled?: boolean;
}

const WHEEL_SIZE = 280;
const WHEEL_TRACK_WIDTH = 60;

export function ClickWheel({
  onRotate,
  onCenterPress,
  onTopPress,
  onRightPress,
  onBottomPress,
  centerIcon = '▶',
  centerLabel = 'Play',
  topIcon = '⋯',
  topLabel = 'Details',
  rightIcon = '💾',
  rightLabel = 'Save',
  bottomIcon = '⭐',
  bottomLabel = 'SOTD',
  disabled = false,
}: ClickWheelProps) {
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);

  const handleRotate = (direction: 'clockwise' | 'counterclockwise') => {
    'worklet';
    // Animate rotation feedback
    const rotationAmount = direction === 'clockwise' ? 15 : -15;
    rotation.value = withSequence(
      withSpring(rotationAmount, { damping: 20, stiffness: 300 }),
      withSpring(0, { damping: 20, stiffness: 300 })
    );
    
    // Pulse effect
    scale.value = withSequence(
      withSpring(1.05, { damping: 15, stiffness: 400 }),
      withSpring(1, { damping: 15, stiffness: 400 })
    );

    onRotate(direction);
  };

  const gesture = useClickWheelGesture({
    onRotate: handleRotate,
    sensitivity: 25,
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${rotation.value}deg` },
      { scale: scale.value },
    ],
  }));

  return (
    <View style={styles.container}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.wheel, animatedStyle]}>
          {/* Outer Ring (Touch Surface) */}
          <View style={styles.outerRing}>
            {/* Ring gradient effect using multiple borders */}
            <View style={styles.ringBorder} />
            
            {/* Rotation indicators */}
            <View style={styles.rotationIndicators}>
              <View style={[styles.indicator, styles.indicatorTop]} />
              <View style={[styles.indicator, styles.indicatorRight]} />
              <View style={[styles.indicator, styles.indicatorBottom]} />
              <View style={[styles.indicator, styles.indicatorLeft]} />
            </View>
          </View>

          {/* Inner Circle */}
          <View style={styles.innerCircle}>
            {/* Action Buttons */}
            <ClickWheelButton
              icon={topIcon}
              label={topLabel}
              onPress={onTopPress}
              position="top"
              disabled={disabled}
            />
            
            <ClickWheelButton
              icon={rightIcon}
              label={rightLabel}
              onPress={onRightPress}
              position="right"
              disabled={disabled}
            />
            
            <ClickWheelButton
              icon={bottomIcon}
              label={bottomLabel}
              onPress={onBottomPress}
              position="bottom"
              disabled={disabled}
            />
            
            {/* Center Play/Pause Button */}
            <ClickWheelButton
              icon={centerIcon}
              label={centerLabel}
              onPress={onCenterPress}
              position="center"
              disabled={disabled}
            />
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  wheel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    position: 'relative',
  },
  outerRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: WHEEL_SIZE / 2,
    backgroundColor: colors.windowBgAlt,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 0,
  },
  ringBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: WHEEL_SIZE / 2,
    borderWidth: borderWidth.thick,
    borderColor: colors.border,
    borderTopColor: colors.windowShadow,
    borderLeftColor: colors.windowShadow,
    borderRightColor: colors.windowHighlight,
    borderBottomColor: colors.windowHighlight,
  },
  rotationIndicators: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  indicator: {
    position: 'absolute',
    width: 4,
    height: 12,
    backgroundColor: colors.borderLight,
    borderRadius: 2,
  },
  indicatorTop: {
    top: 15,
    left: '50%',
    marginLeft: -2,
  },
  indicatorRight: {
    right: 15,
    top: '50%',
    marginTop: -6,
    transform: [{ rotate: '90deg' }],
  },
  indicatorBottom: {
    bottom: 15,
    left: '50%',
    marginLeft: -2,
  },
  indicatorLeft: {
    left: 15,
    top: '50%',
    marginTop: -6,
    transform: [{ rotate: '90deg' }],
  },
  innerCircle: {
    position: 'absolute',
    top: WHEEL_TRACK_WIDTH - 10,
    left: WHEEL_TRACK_WIDTH - 10,
    right: WHEEL_TRACK_WIDTH - 10,
    bottom: WHEEL_TRACK_WIDTH - 10,
    borderRadius: (WHEEL_SIZE - WHEEL_TRACK_WIDTH * 2 + 20) / 2,
    backgroundColor: colors.windowBg,
    shadowColor: '#000',
    shadowOffset: { width: -1, height: -1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
});

