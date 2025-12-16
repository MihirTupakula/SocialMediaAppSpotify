import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { FriendStory } from '@shared/types/api';
import { colors, spacing, borderRadius, borderWidth } from '../../theme';

interface StoriesBarProps {
  stories: FriendStory[];
  onStoryPress: (story: FriendStory) => void;
}

export function StoriesBar({ stories, onStoryPress }: StoriesBarProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {stories.map((story, index) => (
        <TouchableOpacity
          key={index}
          style={styles.storyItem}
          onPress={() => onStoryPress(story)}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.avatarContainer,
              story.isListeningNow && styles.avatarContainerActive,
            ]}
          >
            {story.friend.avatarUrl ? (
              <Image
                source={{ uri: story.friend.avatarUrl }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {story.friend.displayName?.[0] || '?'}
                </Text>
              </View>
            )}
            {story.isListeningNow && (
              <View style={styles.listeningIndicator}>
                <Text style={styles.listeningEmoji}>🎵</Text>
              </View>
            )}
          </View>
          <Text style={styles.username} numberOfLines={1}>
            {story.friend.displayName || story.friend.username || 'Friend'}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  storyItem: {
    alignItems: 'center',
    width: 70,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: borderWidth.medium,
    borderColor: colors.borderMuted,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  avatarContainerActive: {
    borderColor: colors.accentYellow,
    borderWidth: borderWidth.thick,
    shadowColor: colors.accentYellow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 8,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.windowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  listeningIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: colors.accentYellow,
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  listeningEmoji: {
    fontSize: 12,
  },
  username: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 70,
  },
});

