import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { SOTDCard, ReactionsSummary } from '@shared/types/api';
import { Window } from '../../windows/Window';
import { ReactionBar } from '../ReactionBar';
import { TrackActions } from '../TrackActions';
import { TagBadge } from '../TagBadge';
import { CommentSection } from '../CommentSection';
import { PlaylistSelectionModal } from '../../modals/PlaylistSelectionModal';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../../theme';
import { useAudioPlayer } from '../../../hooks/useAudioPlayer';

interface SOTDCardViewProps {
  card: SOTDCard;
}

export function SOTDCardView({ card }: SOTDCardViewProps) {

  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [reactions, setReactions] = useState<ReactionsSummary>(card.reactions);
  const [commentCount, setCommentCount] = useState(card.commentCount);

  // Audio player hook for playing 30-second previews
  const { playSnippet, stopSnippet, isPlaying, currentTrackId } = useAudioPlayer();

  // Check if this specific track is currently playing
  const isThisTrackPlaying = isPlaying && currentTrackId === card.track.id.toString();

  const handleSave = () => {
    setShowPlaylistModal(true);
  };

  const handleReactionsUpdate = (updatedReactions: ReactionsSummary) => {
    setReactions(updatedReactions);
  };

  const handlePlaySnippet = async () => {
    if (isThisTrackPlaying) {
      // Stop playback if this track is already playing
      await stopSnippet();
    } else {
      // Play the preview URL (Deezer MP3)
      if (card.track.previewUrl) {
        await playSnippet(card.track.previewUrl, card.track.id.toString());
      } else {
        // No preview available
        Alert.alert('Preview Unavailable', 'This track does not have a preview available.');
      }
    }
  };

  return (
    <Window title={`SOTD.exe`} icon="🎵" style={styles.card}>
      <View style={styles.content}>
        {/* Author */}
        <View style={styles.authorRow}>
          <Text style={styles.authorName}>
            {card.author.displayName || card.author.username || 'Unknown'}
          </Text>
          <Text style={styles.postType}>Song of the Day</Text>
        </View>

        {/* Tag */}
        {card.tag && (
          <View style={styles.tagRow}>
            <TagBadge tagId={card.tag} />
          </View>
        )}

        {/* Track Info */}
        <View style={styles.trackRow}>
          {card.track.albumArtUrl ? (
            <Image
              source={{ uri: card.track.albumArtUrl }}
              style={styles.albumArt}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.albumArt, styles.albumArtPlaceholder]}>
              <Text style={styles.placeholderText}>🎵</Text>
            </View>
          )}
          <View style={styles.trackInfo}>
            <Text style={styles.trackName} numberOfLines={1}>
              {card.track.name}
            </Text>
            <Text style={styles.artistName} numberOfLines={1}>
              {card.track.artistName}
            </Text>
            {card.caption && (
              <Text style={styles.caption} numberOfLines={2}>
                {card.caption}
              </Text>
            )}
          </View>
        </View>

        {/* Actions */}
        <TrackActions
          track={card.track}
          onPlaySnippet={handlePlaySnippet}
          isPlaying={isThisTrackPlaying}
          onSave={handleSave}
          onAddToPlaylist={() => {}} // Will be used for playlist modal later
        />

        {/* Reactions */}
        <ReactionBar
          reactions={reactions}
          targetType="POST"
          targetId={card.postId}
          onUpdate={handleReactionsUpdate}
        />

        {/* Comments Toggle */}
        <TouchableOpacity
          style={styles.commentsToggle}
          onPress={() => setShowComments(!showComments)}
          activeOpacity={0.7}
        >
          <Text style={styles.commentsIcon}>💬</Text>
          <Text style={styles.commentsText}>
            {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
          </Text>
          <Text style={styles.commentsArrow}>{showComments ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {/* Comments Section */}
        {showComments && (
          <View style={styles.commentsContainer}>
            <CommentSection
              postId={card.postId}
              initialCommentCount={commentCount}
              onCommentAdded={() => setCommentCount(commentCount + 1)}
            />
          </View>
        )}
      </View>

      {/* Playlist Selection Modal */}
      <PlaylistSelectionModal
        visible={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        trackId={card.track.spotifyTrackId}
        trackName={card.track.name}
      />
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
  authorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  postType: {
    ...typography.caption,
    color: colors.textMuted,
  },
  tagRow: {
    flexDirection: 'row',
  },
  trackRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  albumArt: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  albumArtPlaceholder: {
    backgroundColor: colors.windowBgAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 32,
  },
  trackInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  trackName: {
    ...typography.titleSmall,
    color: colors.textPrimary,
  },
  artistName: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  caption: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  commentsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
  },
  commentsIcon: {
    fontSize: 16,
  },
  commentsText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
    flex: 1,
  },
  commentsArrow: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  commentsContainer: {
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
  },
});

