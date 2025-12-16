import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TrendingCard } from '@shared/types/api';
import { Window } from '../../windows/Window';
import { ReactionBar } from '../ReactionBar';
import { colors, spacing, typography } from '../../../theme';

interface TrendingCardViewProps {
  card: TrendingCard;
}

export function TrendingCardView({ card }: TrendingCardViewProps) {
  return (
    <Window title="Trending.exe" icon="📈" style={styles.card}>
      <View style={styles.content}>
        <Text style={styles.title}>{card.title}</Text>
        {card.tracks.map((track) => (
          <View key={track.id} style={styles.trackRow}>
            <View style={styles.trackInfo}>
              <Text style={styles.trackName}>{track.name}</Text>
              <Text style={styles.artistName}>{track.artistName}</Text>
            </View>
            <ReactionBar
              reactions={track.reactions}
              targetType="TRACK"
              targetId={track.id}
            />
          </View>
        ))}
      </View>
    </Window>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  content: {
    gap: spacing.md,
  },
  title: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  trackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  trackInfo: {
    flex: 1,
  },
  trackName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  artistName: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
});

