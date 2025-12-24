import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

interface Y2KButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Y2KButton({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
}: Y2KButtonProps) {
  // Explicitly map size and variant to avoid dynamic property access issues with reanimated
  const sizeStyle = size === 'small' ? styles.small : size === 'large' ? styles.large : styles.medium;
  const variantStyle = variant === 'primary' ? styles.primary : variant === 'secondary' ? styles.secondary : styles.accent;
  const sizeTextStyle = size === 'small' ? styles.smallText : size === 'large' ? styles.largeText : styles.mediumText;
  const variantTextStyle = variant === 'primary' ? styles.primaryText : variant === 'secondary' ? styles.secondaryText : styles.accentText;

  const buttonStyle = [
    styles.base,
    variantStyle,
    sizeStyle,
    disabled && styles.disabled,
    style,
  ].filter(Boolean);

  const buttonTextStyle = [
    styles.text,
    variantTextStyle,
    sizeTextStyle,
    disabled && styles.disabledText,
    textStyle,
  ].filter(Boolean);

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.textPrimary : colors.textWhite} />
      ) : (
        <Text style={buttonTextStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: borderRadius.pill,
    borderWidth: borderWidth.thick,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  primary: {
    backgroundColor: colors.windowBg,
    borderColor: colors.border,
  },
  secondary: {
    backgroundColor: colors.windowBgAlt,
    borderColor: colors.borderMuted,
  },
  accent: {
    backgroundColor: colors.accentYellow,
    borderColor: colors.border,
  },
  small: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 36,
  },
  medium: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
  },
  large: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    minHeight: 56,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    ...typography.button,
  },
  primaryText: {
    color: colors.textPrimary,
  },
  secondaryText: {
    color: colors.textSecondary,
  },
  accentText: {
    color: colors.textPrimary,
  },
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },
  disabledText: {
    opacity: 0.6,
  },
});

