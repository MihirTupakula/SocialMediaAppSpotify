import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SOTDCard, ReactionsSummary } from '@shared/types/api';
import { Window } from '../../windows/Window';
import { ReactionBar } from '../ReactionBar';
import { TrackActions } from '../TrackActions';
import { TagBadge } from '../TagBadge';
import { CommentSection } from '../CommentSection';
import { PlaylistSelectionModal } from '../../modals/PlaylistSelectionModal';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../../theme';
import { useAudioPlayer } from '../../../contexts/AudioPlayerContext';
import { trackApi } from '../../../api/track';

interface SOTDCardViewProps {
  card: SOTDCard;
}

// Helper function for error logging
const logComponentError = (error: any, context: string) => {
  console.error(`[SOTDCard] COMPONENT_ERROR_${context}`, {
    ts: Date.now(),
    error: error?.message,
    errorName: error?.name,
    errorStack: error?.stack,
    errorCode: error?.code,
  });
};

export function SOTDCardView({ card }: SOTDCardViewProps) {
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [reactions, setReactions] = useState<ReactionsSummary>(card.reactions);
  const [commentCount, setCommentCount] = useState(card.commentCount);
  const [isLoadingPlayback, setIsLoadingPlayback] = useState(false);

  // Audio player with Deezer/iTunes fallback support
  const { toggle, toggleUrl, isPlaying, currentTrackId, isLoading, currentSource } = useAudioPlayer();

  // Check if this specific track is currently playing
  const trackId = card.track.id.toString();
  const isThisTrackPlaying = isPlaying && currentTrackId === trackId;

  const handleSave = () => {
    setShowPlaylistModal(true);
  };

  const handleReactionsUpdate = (updatedReactions: ReactionsSummary) => {
    setReactions(updatedReactions);
  };

  const handlePlaySnippet = async () => {
    const t0 = Date.now();
    const opId = Math.random().toString(16).slice(2);

    console.log('[SOTDCard] PLAY_TAPPED', {
      opId,
      ts: Date.now(),
      trackId,
      trackName: card.track.name,
      artistName: card.track.artistName,
      isCurrentlyPlaying: isThisTrackPlaying,
      currentTrackId,
      isPlaying,
      isLoading,
    });

    // If already playing this track, just toggle pause/resume
    if (currentTrackId === trackId) {
      console.log('[SOTDCard] TOGGLE_EXISTING_TRACK', {
        opId,
        trackId,
        isPlaying,
        willPause: isPlaying,
      });

      const result = await toggleUrl(trackId, card.track.previewUrl || '');

      console.log('[SOTDCard] TOGGLE_EXISTING_RESULT', {
        opId,
        trackId,
        result,
        ms: Date.now() - t0,
      });
      return;
    }

    setIsLoadingPlayback(true);
    console.log('[SOTDCard] SET_LOADING_TRUE', { opId, trackId });

    try {
      // Fetch snippet to get preview sources with fallback chain
      const snippetT0 = Date.now();
      console.log('[SOTDCard] SNIPPET_REQUEST_START', {
        opId,
        trackId,
        ts: snippetT0,
      });

      const snippetResponse = await trackApi.getSnippet(trackId);
      const snippetMs = Date.now() - snippetT0;

      const track = snippetResponse.track;
      const previewSources = track.previewSources;

      console.log('[SOTDCard] SNIPPET_RESPONSE_OK', {
        opId,
        trackId,
        ms: snippetMs,
        hasPreviewSources: !!previewSources,
        primarySource: previewSources?.primary?.source || 'none',
        primaryFormat: previewSources?.primary?.format || 'none',
        primaryIsProtected: previewSources?.primary?.isProtected || false,
        fallbackCount: previewSources?.fallbacks?.length || 0,
        fallbackSources: previewSources?.fallbacks?.map((f) => f.source) || [],
        hasLegacyPreview: !!track.previewUrl,
      });

      // Check if we have any preview sources
      const hasPreviewSources =
        previewSources && (previewSources.primary || previewSources.fallbacks.length > 0);

      if (!hasPreviewSources && !track.previewUrl) {
        console.error('[SOTDCard] NO_PREVIEW_AVAILABLE', {
          opId,
          trackId,
          trackName: card.track.name,
        });

        setIsLoadingPlayback(false);
        Alert.alert('Preview Unavailable', `No preview available for "${card.track.name}".`);
        return;
      }

      // Play using the fallback chain if available, otherwise use legacy URL
      const playT0 = Date.now();
      let result;

      if (previewSources && (previewSources.primary || previewSources.fallbacks.length > 0)) {
        console.log('[SOTDCard] CALLING_TOGGLE_WITH_SOURCES', {
          opId,
          trackId,
          primarySource: previewSources.primary?.source || 'none',
          fallbackCount: previewSources.fallbacks.length,
          ts: playT0,
        });

        result = await toggle(trackId, previewSources);
      } else {
        console.log('[SOTDCard] CALLING_TOGGLE_WITH_URL', {
          opId,
          trackId,
          previewUrl: track.previewUrl?.substring(0, 80) + '...',
          ts: playT0,
        });

        result = await toggleUrl(trackId, track.previewUrl || '');
      }

      const playMs = Date.now() - playT0;
      let totalMs = Date.now() - t0;

      console.log('[SOTDCard] TOGGLE_RESULT', {
        opId,
        trackId,
        result,
        playMs,
        totalMs,
        success: result.ok,
        source: result.source,
        error: result.error,
        needsRefresh: result.needsRefresh,
      });

      // If playback failed due to expired URLs, retry with force refresh
      if (!result.ok && result.needsRefresh) {
        console.log('[SOTDCard] RETRYING_WITH_FORCE_REFRESH', {
          opId,
          trackId,
          reason: 'URL expired (403)',
        });

        try {
          // Fetch fresh URLs
          const freshSnippetResponse = await trackApi.getSnippet(trackId, { forceRefresh: true });
          const freshTrack = freshSnippetResponse.track;
          const freshPreviewSources = freshTrack.previewSources;

          console.log('[SOTDCard] FRESH_SNIPPET_RESPONSE', {
            opId,
            trackId,
            primarySource: freshPreviewSources?.primary?.source || 'none',
            fallbackCount: freshPreviewSources?.fallbacks?.length || 0,
          });

          if (freshPreviewSources?.primary || (freshPreviewSources?.fallbacks?.length ?? 0) > 0) {
            const retryResult = await toggle(trackId, freshPreviewSources!);

            console.log('[SOTDCard] RETRY_RESULT', {
              opId,
              trackId,
              success: retryResult.ok,
              source: retryResult.source,
              error: retryResult.error,
            });

            if (retryResult.ok) {
              console.log('[SOTDCard] RETRY_SUCCESS', {
                opId,
                trackId,
                source: retryResult.source,
                totalMs: Date.now() - t0,
              });
              return; // Success on retry!
            }

            // Update result for error handling below
            result = retryResult;
          }
        } catch (retryError: any) {
          console.error('[SOTDCard] RETRY_ERROR', {
            opId,
            trackId,
            error: retryError?.message,
          });
        }

        totalMs = Date.now() - t0;
      }

      if (!result.ok) {
        console.error('[SOTDCard] PLAY_FAILED', {
          opId,
          trackId,
          trackName: card.track.name,
          error: result.error,
          totalMs,
        });

        Alert.alert('Playback Error', result.error || `Could not play "${card.track.name}".`);
      } else {
        console.log('[SOTDCard] PLAY_SUCCESS', {
          opId,
          trackId,
          source: result.source,
          totalMs,
        });
      }
    } catch (error: any) {
      const totalMs = Date.now() - t0;
      logComponentError(error, 'HANDLE_PLAY_SNIPPET');
      console.error('[SOTDCard] PLAY_ERROR', {
        opId,
        trackId,
        ts: Date.now(),
        totalMs,
        error: error?.message,
        errorName: error?.name,
        errorCode: error?.code,
      });

      Alert.alert('Error', `Failed to play track: ${error?.message || 'Unknown error'}`);
    } finally {
      setIsLoadingPlayback(false);
      console.log('[SOTDCard] SET_LOADING_FALSE', {
        opId,
        trackId,
        totalMs: Date.now() - t0,
      });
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
          isLoading={isLoadingPlayback || (isLoading && currentTrackId === trackId)}
          onSave={handleSave}
          onAddToPlaylist={() => {}}
        />

        {/* Reactions - Increased spacing from actions */}
        <View style={styles.reactionsContainer}>
          <ReactionBar
            reactions={reactions}
            targetType="POST"
            targetId={card.postId}
            onUpdate={handleReactionsUpdate}
          />
        </View>

        {/* Comment toggle - Clear button style with increased spacing */}
        <TouchableOpacity
          style={styles.commentToggle}
          onPress={() => setShowComments(!showComments)}
          activeOpacity={0.7}
        >
          <Text style={styles.commentToggleText}>
            {showComments ? 'Hide' : 'Show'} Comments ({commentCount})
          </Text>
        </TouchableOpacity>

        {/* Comments - Dropdown section */}
        {showComments && (
          <View style={styles.commentsContainer}>
            <CommentSection
              postId={card.postId}
              initialCommentCount={commentCount}
              onCommentAdded={() => {
                // Increment comment count when a new comment is added
                setCommentCount((prev) => prev + 1);
              }}
            />
          </View>
        )}
      </View>

      {/* Playlist Modal */}
      <PlaylistSelectionModal
        visible={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        spotifyTrackId={card.track.spotifyTrackId}
        trackName={card.track.name}
        artistName={card.track.artistName}
      />
    </Window>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  content: {
    padding: spacing.sm,
  },
  authorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  authorName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  postType: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  tagRow: {
    marginBottom: spacing.xs,
  },
  trackRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  albumArt: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.sm,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  albumArtPlaceholder: {
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 24,
  },
  trackInfo: {
    flex: 1,
    marginLeft: spacing.sm,
    justifyContent: 'center',
  },
  trackName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  artistName: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  caption: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  // NEW: Container for reactions with increased top margin
  reactionsContainer: {
    marginTop: spacing.lg, // Increased from implicit spacing to spacing.lg
    marginBottom: spacing.md, // Increased spacing before comments
  },
  // UPDATED: Clear button style for comments toggle
  commentToggle: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent', // Clear/transparent background
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    marginTop: spacing.md, // Additional spacing from reactions
  },
  commentToggleText: {
    ...typography.body,
    color: colors.text,
    fontSize: 14,
  },
  // NEW: Container for comments dropdown
  commentsContainer: {
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: borderWidth.thin,
    borderTopColor: colors.border,
  },
});

export default SOTDCardView;
