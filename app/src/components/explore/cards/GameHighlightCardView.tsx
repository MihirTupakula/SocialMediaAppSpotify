import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GameHighlightCard } from '@shared/types/api';
import { Window } from '../../windows/Window';
import { ReactionBar } from '../ReactionBar';
import { colors, spacing, typography } from '../../../theme';

interface GameHighlightCardViewProps {
  card: GameHighlightCard;
}

export function GameHighlightCardView({ card }: GameHighlightCardViewProps) {
  return (
    <Window title="Game_Highlights.exe" icon="🎮" style={styles.card}>
      <View style={styles.content}>
        <Text style={styles.title}>{card.title}</Text>
        
        {card.mostMissedTrack && (
          <View style={styles.trackSection}>
            <Text style={styles.sectionTitle}>Most Missed</Text>
            <Text style={styles.trackName}>{card.mostMissedTrack.name}</Text>
            <Text style={styles.artistName}>{card.mostMissedTrack.artistName}</Text>
            <ReactionBar
              reactions={card.mostMissedTrack.reactions}
              targetType="TRACK"
              targetId={card.mostMissedTrack.id}
            />
          </View>
        )}

        {card.mostGuessedTrack && (
          <View style={styles.trackSection}>
            <Text style={styles.sectionTitle}>Most Guessed</Text>
            <Text style={styles.trackName}>{card.mostGuessedTrack.name}</Text>
            <Text style={styles.artistName}>{card.mostGuessedTrack.artistName}</Text>
            <ReactionBar
              reactions={card.mostGuessedTrack.reactions}
              targetType="TRACK"
              targetId={card.mostGuessedTrack.id}
            />
          </View>
        )}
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
  trackSection: {
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: 8,
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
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

