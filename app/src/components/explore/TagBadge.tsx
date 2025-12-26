import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SOTDTagId } from '@shared/types/api';
import { getTagById } from '../../constants/tags';
import { borderRadius } from '../../theme';

interface TagBadgeProps {
  tagId: SOTDTagId | null;
  size?: 'small' | 'medium';
}

export function TagBadge({ tagId, size = 'small' }: TagBadgeProps) {
  const tag = getTagById(tagId);

  if (!tag) return null;

  return (
    <View style={[styles.badge, { backgroundColor: tag.color }]}>
      <Text style={styles.emoji}>{tag.emoji}</Text>
      <Text style={styles.label}>{tag.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  emoji: {
    fontSize: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
