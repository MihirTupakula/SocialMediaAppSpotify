import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SeasonCard } from '@shared/types/api';
import { Window } from '../../windows/Window';
import { ReactionBar } from '../ReactionBar';
import { colors, spacing, typography } from '../../../theme';

interface SeasonCardViewProps {
  card: SeasonCard;
}

export function SeasonCardView({ card }: SeasonCardViewProps) {
  return (
    <Window title="Season.exe" icon="🍂" style={styles.card}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.authorName}>
            {card.author.displayName || card.author.username || 'Unknown'}
          </Text>
          {card.title && <Text style={styles.title}>{card.title}</Text>}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tracks}>
          {card.tracks.map((track) => (
            <View key={track.id} style={styles.trackItem}>
              <Text style={styles.trackName} numberOfLines={1}>
                {track.name}
              </Text>
              <Text style={styles.artistName} numberOfLines={1}>
                {track.artistName}
              </Text>
            </View>
          ))}
        </ScrollView>

        <ReactionBar
          reactions={card.reactions}
          targetType="POST"
          targetId={card.postId}
        />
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
  header: {
    gap: spacing.xs,
  },
  authorName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  title: {
    ...typography.titleSmall,
    color: colors.textSecondary,
  },
  tracks: {
    marginVertical: spacing.sm,
  },
  trackItem: {
    width: 120,
    marginRight: spacing.md,
    padding: spacing.sm,
    backgroundColor: colors.windowBgAlt,
    borderRadius: 8,
  },
  trackName: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  artistName: {
    ...typography.caption,
    color: colors.textMuted,
  },
});

