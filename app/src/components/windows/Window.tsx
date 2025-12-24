import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography, window } from '../../theme';

interface WindowProps {
  title: string;
  icon?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  onClose?: () => void;
}

export function Window({ title, icon, children, style, onClose }: WindowProps) {
  return (
    <View style={[styles.container, style]}>
      {/* Title Bar */}
      <View style={styles.titleBar}>
        <View style={styles.titleBarLeft}>
          {icon && <Text style={styles.icon}>{icon}</Text>}
          <Text style={styles.title}>{title}</Text>
        </View>
        {onClose && (
          <View style={styles.windowControls}>
            <TouchableOpacity style={styles.controlButton} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.controlText}>×</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.windowBg,
    borderRadius: borderRadius.window,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  titleBar: {
    height: window.titleBarHeight,
    backgroundColor: colors.windowBgAlt,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  titleBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  icon: {
    fontSize: 16,
  },
  title: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  windowControls: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  controlButton: {
    width: 20,
    height: 20,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlText: {
    color: colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: window.padding,
  },
});

