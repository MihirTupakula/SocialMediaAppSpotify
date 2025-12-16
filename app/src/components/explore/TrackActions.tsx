import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { TrackSummary } from '@shared/types/api';
import { Y2KButton } from '../buttons/Y2KButton';
import { colors, spacing } from '../../theme';

interface TrackActionsProps {
  track: TrackSummary;
  onPlaySnippet: () => void;
  onSave: () => void;
  onAddToPlaylist: () => void;
}

export function TrackActions({ onPlaySnippet, onSave, onAddToPlaylist }: TrackActionsProps) {
  return (
    <View style={styles.container}>
      <Y2KButton
        title="▶ Play"
        onPress={onPlaySnippet}
        variant="primary"
        size="small"
        style={styles.button}
      />
      <Y2KButton
        title="💾 Save"
        onPress={onSave}
        variant="secondary"
        size="small"
        style={styles.button}
      />
      <Y2KButton
        title="+ Playlist"
        onPress={onAddToPlaylist}
        variant="secondary"
        size="small"
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});

