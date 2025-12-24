import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

interface ClickWheelButtonProps {
  icon: string;
  label: string;
  onPress: () => void;
  position: 'top' | 'right' | 'bottom' | 'center';
  disabled?: boolean;
}

export function ClickWheelButton({ icon, label, onPress, position, disabled }: ClickWheelButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        styles[`button${position.charAt(0).toUpperCase() + position.slice(1)}` as keyof typeof styles],
        disabled && styles.buttonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={styles.buttonInner}>
        <Text style={[styles.icon, disabled && styles.iconDisabled]}>{icon}</Text>
        <Text style={[styles.label, disabled && styles.labelDisabled]}>{label}</Text>
      </View>
      
      {/* Window Chrome Border */}
      <View style={styles.buttonBorder} />
    </TouchableOpacity>
  );
}

const buttonSize = 70;
const centerButtonSize = 80;

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.windowBg,
    borderRadius: borderRadius.full,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 0,
  },
  buttonTop: {
    top: 0,
    left: '50%',
    marginLeft: -buttonSize / 2,
    width: buttonSize,
    height: buttonSize,
  },
  buttonRight: {
    right: 0,
    top: '50%',
    marginTop: -buttonSize / 2,
    width: buttonSize,
    height: buttonSize,
  },
  buttonBottom: {
    bottom: 0,
    left: '50%',
    marginLeft: -buttonSize / 2,
    width: buttonSize,
    height: buttonSize,
  },
  buttonCenter: {
    top: '50%',
    left: '50%',
    marginLeft: -centerButtonSize / 2,
    marginTop: -centerButtonSize / 2,
    width: centerButtonSize,
    height: centerButtonSize,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  icon: {
    fontSize: 24,
  },
  label: {
    ...typography.captionSmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  iconDisabled: {
    opacity: 0.5,
  },
  labelDisabled: {
    opacity: 0.5,
  },
  buttonBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: borderRadius.full,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderTopColor: colors.windowHighlight,
    borderLeftColor: colors.windowHighlight,
    borderRightColor: colors.windowShadow,
    borderBottomColor: colors.windowShadow,
    pointerEvents: 'none',
  },
});

