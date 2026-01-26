import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { TrackSummary } from '@shared/types/api';
import { colors, spacing } from '../../theme';

interface TrackActionsProps {
  track: TrackSummary;
  onPlaySnippet: () => void;
  onSave: () => void;
  onAddToPlaylist: () => void;
  isPlaying?: boolean;
  isLoading?: boolean;
}

export function TrackActions({ onPlaySnippet, onSave, isPlaying = false, isLoading = false }: TrackActionsProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.iconButton} 
        onPress={onPlaySnippet}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={colors.textPrimary} />
        ) : (
          <Text style={styles.icon}>{isPlaying ? '⏸' : '▶'}</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.iconButton} onPress={onSave}>
        <Text style={styles.icon}>💾</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'center',
  },
  iconButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.windowBgAlt,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 24,
  },
});

