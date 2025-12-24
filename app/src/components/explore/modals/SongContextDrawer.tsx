import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from 'react-native';
import { ExploreCard, TrackSummary, ReactionType } from '@shared/types/api';
import { ReactionBar } from '../ReactionBar';
import { Y2KButton } from '../../buttons/Y2KButton';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../../theme';

interface SongContextDrawerProps {
  visible: boolean;
  onClose: () => void;
  card: ExploreCard | null;
  track: TrackSummary | null;
  onSave: () => void;
  onAddToPlaylist: () => void;
  onPostAsSOTD?: () => void;
  onOpenSpotify?: () => void;
}

function getCardDetails(card: ExploreCard | null): {
  title: string;
  description: string;
  caption?: string;
} {
  if (!card) {
    return { title: 'Track Details', description: '' };
  }

  switch (card.type) {
    case 'SOTD':
      return {
        title: `${card.author.displayName || card.author.username}'s Song of the Day`,
        description: `Shared ${new Date(card.createdAt).toLocaleDateString()}`,
        caption: card.caption || undefined,
      };
    case 'SEASON':
      return {
        title: card.title || 'Season',
        description: `A collection from ${card.author.displayName || card.author.username}`,
      };
    case 'TRENDING':
      return {
        title: 'Trending Now',
        description: 'Popular with your friends right now',
      };
    case 'BREAKING_OUT':
      return {
        title: 'Breaking Out',
        description: 'Gaining momentum in your network',
      };
    case 'GAME_HIGHLIGHT':
      return {
        title: 'Daily Game Highlight',
        description: 'Featured in today\'s music game',
      };
    default:
      return { title: 'Track Details', description: '' };
  }
}

export function SongContextDrawer({
  visible,
  onClose,
  card,
  track,
  onSave,
  onAddToPlaylist,
  onPostAsSOTD,
  onOpenSpotify,
}: SongContextDrawerProps) {
  const details = getCardDetails(card);

  if (!track) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.drawer} onPress={(e) => e.stopPropagation()}>
          {/* Handle Bar */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{details.title}</Text>
            <Text style={styles.subtitle}>{details.description}</Text>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Album Art & Track Info */}
            <View style={styles.trackSection}>
              {track.albumArtUrl && (
                <Image
                  source={{ uri: track.albumArtUrl }}
                  style={styles.albumArt}
                  resizeMode="cover"
                />
              )}
              <View style={styles.trackInfo}>
                <Text style={styles.trackName}>{track.name}</Text>
                <Text style={styles.artistName}>{track.artistName}</Text>
                {track.albumName && (
                  <Text style={styles.albumName}>{track.albumName}</Text>
                )}
                {track.durationMs && (
                  <Text style={styles.duration}>
                    {Math.floor(track.durationMs / 60000)}:
                    {Math.floor((track.durationMs % 60000) / 1000)
                      .toString()
                      .padStart(2, '0')}
                  </Text>
                )}
              </View>
            </View>

            {/* Caption (if SOTD) */}
            {details.caption && (
              <View style={styles.captionSection}>
                <Text style={styles.captionLabel}>Caption:</Text>
                <Text style={styles.captionText}>{details.caption}</Text>
              </View>
            )}

            {/* Reactions */}
            {card && card.type === 'SOTD' && (
              <View style={styles.reactionsSection}>
                <Text style={styles.sectionLabel}>React</Text>
                <ReactionBar
                  reactions={card.reactions}
                  targetType="POST"
                  targetId={card.postId}
                />
              </View>
            )}

            {/* Actions */}
            <View style={styles.actionsSection}>
              <Y2KButton
                title="💾 Save to Liked Songs"
                onPress={onSave}
                variant="primary"
                fullWidth
              />
              
              <Y2KButton
                title="📝 Add to Playlist"
                onPress={onAddToPlaylist}
                variant="secondary"
                fullWidth
              />

              {onPostAsSOTD && (
                <Y2KButton
                  title="⭐ Post as My SOTD"
                  onPress={onPostAsSOTD}
                  variant="accent"
                  fullWidth
                />
              )}

              {onOpenSpotify && (
                <Y2KButton
                  title="🎵 Open in Spotify"
                  onPress={onOpenSpotify}
                  variant="secondary"
                  fullWidth
                />
              )}
            </View>
          </ScrollView>

          {/* Close Button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  drawer: {
    backgroundColor: colors.windowBg,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '90%',
    borderWidth: borderWidth.thick,
    borderColor: colors.border,
    borderTopColor: colors.windowHighlight,
    borderLeftColor: colors.windowHighlight,
    borderRightColor: colors.windowShadow,
    borderBottomWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: colors.borderLight,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.borderLight,
  },
  title: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  content: {
    flex: 1,
  },
  trackSection: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  albumArt: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
  },
  trackInfo: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  trackName: {
    ...typography.titleMedium,
    color: colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
  },
  artistName: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  albumName: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
  },
  duration: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  captionSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderTopWidth: borderWidth.thin,
    borderBottomWidth: borderWidth.thin,
    borderColor: colors.borderLight,
  },
  captionLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  captionText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontStyle: 'italic',
  },
  reactionsSection: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionLabel: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  actionsSection: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  closeButton: {
    margin: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    alignItems: 'center',
  },
  closeButtonText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});

