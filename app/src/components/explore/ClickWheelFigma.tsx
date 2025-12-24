import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
} from 'react-native-reanimated';
import { useClickWheelGesture } from '../../hooks/useClickWheelGesture';
import { colors } from '../../theme';

type WheelMode = 'DEFAULT' | 'SAVE' | 'REACTION';

interface ClickWheelFigmaProps {
  mode?: WheelMode;
  onRotate: (direction: 'clockwise' | 'counterclockwise') => void;
  onTopPress: () => void;      // Details (⊕)
  onLeftPress: () => void;      // React (💬) or Back (←)
  onRightPress: () => void;     // Save (⊕)
  onBottomPress: () => void;    // Menu (☰)
  isDimmed?: boolean;
}

const WHEEL_SIZE = 260;  // Figma spec: 260px (was 280px)
const CENTER_SIZE = 140;  // Figma spec: 140px center circle
const BUTTON_OFFSET = 15; // Figma spec: 15px from edge

export function ClickWheelFigma({
  mode = 'DEFAULT',
  onRotate,
  onTopPress,
  onLeftPress,
  onRightPress,
  onBottomPress,
  isDimmed = false,
}: ClickWheelFigmaProps) {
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
    opacity: isDimmed ? 0.3 : 1,
  }));

  // Determine button icons based on mode
  const topIcon = '⊕';  // Details
  const leftIcon = mode === 'SAVE' ? '←' : '💬';  // Back or React
  const rightIcon = '⊕';  // Save
  const bottomIcon = '☰';  // Menu

  return (
    <View style={styles.container}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.wheel, animatedStyle]}>
          {/* Outer Ring (Track) - Flat gray per Figma */}
          <View style={styles.outerRing}>
            {/* Center Circle - White */}
            <View style={styles.centerCircle} />
            
            {/* Top Button - Details */}
            {mode !== 'SAVE' && (
              <TouchableOpacity 
                style={[styles.button, styles.buttonTop]}
                onPress={onTopPress}
                activeOpacity={0.7}
              >
                <Text style={styles.buttonIcon}>{topIcon}</Text>
              </TouchableOpacity>
            )}
            
            {/* Left Button - React or Back */}
            <TouchableOpacity 
              style={[styles.button, styles.buttonLeft]}
              onPress={onLeftPress}
              activeOpacity={0.7}
            >
              <Text style={styles.buttonIcon}>{leftIcon}</Text>
            </TouchableOpacity>
            
            {/* Right Button - Save */}
            {mode !== 'SAVE' && (
              <TouchableOpacity 
                style={[styles.button, styles.buttonRight]}
                onPress={onRightPress}
                activeOpacity={0.7}
              >
                <Text style={styles.buttonIcon}>{rightIcon}</Text>
              </TouchableOpacity>
            )}
            
            {/* Bottom Button - Menu */}
            {mode !== 'SAVE' && (
              <TouchableOpacity 
                style={[styles.button, styles.buttonBottom]}
                onPress={onBottomPress}
                activeOpacity={0.7}
              >
                <Text style={styles.buttonIcon}>{bottomIcon}</Text>
              </TouchableOpacity>
            )}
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
  },
  wheel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
  },
  outerRing: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    borderRadius: WHEEL_SIZE / 2,
    backgroundColor: colors.wheelBackground,  // #D3D3D3 flat gray
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerCircle: {
    width: CENTER_SIZE,
    height: CENTER_SIZE,
    borderRadius: CENTER_SIZE / 2,
    backgroundColor: colors.wheelCenter,  // #FFFFFF white
  },
  button: {
    position: 'absolute',
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonTop: {
    top: BUTTON_OFFSET,
    alignSelf: 'center',
  },
  buttonLeft: {
    left: BUTTON_OFFSET,
    top: '50%',
    marginTop: -22,
  },
  buttonRight: {
    right: BUTTON_OFFSET,
    top: '50%',
    marginTop: -22,
  },
  buttonBottom: {
    bottom: BUTTON_OFFSET,
    alignSelf: 'center',
  },
  buttonIcon: {
    fontSize: 24,
    color: colors.textPrimary,
  },
});

