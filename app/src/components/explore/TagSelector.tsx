import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SOTD_TAGS } from '../../constants/tags';
import { SOTDTagId } from '@shared/types/api';
import { colors, spacing, borderRadius, borderWidth } from '../../theme';

interface TagSelectorProps {
  selectedTag: SOTDTagId | null;
  onSelectTag: (tagId: SOTDTagId | null) => void;
}

export function TagSelector({ selectedTag, onSelectTag }: TagSelectorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Tag (optional)</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {SOTD_TAGS.map((tag) => {
          const isSelected = selectedTag === tag.id;
          return (
            <TouchableOpacity
              key={tag.id}
              style={[
                styles.tagChip,
                isSelected && { backgroundColor: tag.color },
              ]}
              onPress={() => onSelectTag(isSelected ? null : tag.id)}
            >
              <Text style={styles.tagEmoji}>{tag.emoji}</Text>
              <Text style={[styles.tagLabel, isSelected && styles.tagLabelSelected]}>
                {tag.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  scrollView: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    backgroundColor: colors.windowBgAlt,
  },
  tagEmoji: {
    fontSize: 16,
  },
  tagLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  tagLabelSelected: {
    color: '#FFFFFF',
  },
});
