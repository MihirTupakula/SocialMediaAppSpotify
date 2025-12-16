import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ReactionsSummary, ReactionTargetType } from '@shared/types/api';
import { reactionsApi } from '../../api/reactions';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

interface ReactionBarProps {
  reactions: ReactionsSummary;
  targetType: ReactionTargetType;
  targetId: number;
  onUpdate?: (reactions: ReactionsSummary) => void;
}

const REACTION_EMOJIS = {
  LIKE: '❤️',
  FIRE: '🔥',
  WOW: '😮',
  FUNNY: '😂',
} as const;

export function ReactionBar({ reactions, targetType, targetId, onUpdate }: ReactionBarProps) {
  const handleReactionPress = async (reactionType: 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY') => {
    try {
      if (reactions.currentUserReaction === reactionType) {
        // Remove reaction
        const response = await reactionsApi.remove({ targetType, targetId });
        onUpdate?.(response.reactions);
      } else {
        // Add/change reaction
        const response = await reactionsApi.add({ targetType, targetId, reactionType });
        onUpdate?.(response.reactions);
      }
    } catch (error) {
      console.error('Error updating reaction:', error);
    }
  };

  return (
    <View style={styles.container}>
      {(['LIKE', 'FIRE', 'WOW', 'FUNNY'] as const).map((type) => {
        const count = reactions.countsByType[type];
        const isActive = reactions.currentUserReaction === type;

        return (
          <TouchableOpacity
            key={type}
            style={[styles.reactionButton, isActive && styles.reactionButtonActive]}
            onPress={() => handleReactionPress(type)}
            activeOpacity={0.7}
          >
            <Text style={styles.emoji}>{REACTION_EMOJIS[type]}</Text>
            {count > 0 && (
              <Text style={[styles.count, isActive && styles.countActive]}>
                {count}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  reactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
    backgroundColor: colors.windowBgAlt,
  },
  reactionButtonActive: {
    borderColor: colors.accentYellow,
    backgroundColor: colors.accentYellow,
    borderWidth: borderWidth.medium,
  },
  emoji: {
    fontSize: 18,
  },
  count: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  countActive: {
    color: colors.textPrimary,
  },
});

