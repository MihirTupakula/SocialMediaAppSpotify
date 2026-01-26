import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { FriendStory, StoryTrack } from '@shared/types/api';
import { Window } from '../windows/Window';
import { TrackActions } from '../explore/TrackActions';
import { ReactionBar } from '../explore/ReactionBar';
import { useAudioPlayer } from '../../contexts/AudioPlayerContext';
import { trackApi } from '../../api/track';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

interface FriendListeningModalProps {
  story: FriendStory;
  visible: boolean;
  onClose: () => void;
}

export function FriendListeningModal({ story, visible, onClose }: FriendListeningModalProps) {
  const { toggle, isPlaying, currentTrackId, isLoading } = useAudioPlayer();
  const [loadingTrackId, setLoadingTrackId] = useState<number | null>(null);

  const handlePlaySnippet = async (track: StoryTrack) => {
    const trackId = track.id.toString();
    const t0 = Date.now();
    
    console.log('[FriendModal] PLAY_TAPPED', {
      ts: Date.now(),
      trackId,
      trackName: track.name,
      isCurrentlyPlaying: isPlaying && currentTrackId === trackId,
    });

    // If already playing this track, just toggle pause/resume
    if (currentTrackId === trackId) {
      const result = await toggle(trackId, '');
      console.log('[FriendModal] TOGGLE_EXISTING', { trackId, result });
      return;
    }

    try {
      setLoadingTrackId(track.id);
      
      // Fetch snippet to get preview URL
      console.log('[FriendModal] SNIPPET_REQUEST_START', { trackId, ts: Date.now() });
      
      const snippetResponse = await trackApi.getSnippet(trackId);
      const trackData = snippetResponse.track;
      
      console.log('[FriendModal] SNIPPET_RESPONSE_OK', {
        trackId,
        ts: Date.now(),
        ms: Date.now() - t0,
        hasPreview: !!trackData.previewUrl,
        previewHost: trackData.previewUrl ? new URL(trackData.previewUrl).hostname : null,
      });

      // Check for preview URL
      if (!trackData.previewUrl) {
        Alert.alert(
          'Preview Unavailable',
          `No preview available for "${track.name}".`
        );
        return;
      }

      // Play using simplified toggle (preview only)
      const result = await toggle(trackId, trackData.previewUrl);

      const totalMs = Date.now() - t0;
      console.log('[FriendModal] PLAY_COMPLETE', {
        trackId,
        ts: Date.now(),
        totalMs,
        success: result.ok,
      });

      if (!result.ok) {
        console.log('[FriendModal] PLAY_FAILED', { trackId, error: result.error });
        Alert.alert(
          'Playback Error',
          result.error || `Could not play "${track.name}".`
        );
      }
    } catch (error: any) {
      const totalMs = Date.now() - t0;
      console.error('[FriendModal] PLAY_ERROR', {
        trackId,
        ts: Date.now(),
        totalMs,
        error: error?.message,
      });
      Alert.alert('Error', 'Failed to play track. Please try again.');
    } finally {
      setLoadingTrackId(null);
    }
  };

  const isTrackPlaying = (trackId: number) => 
    isPlaying && currentTrackId === trackId.toString();

  const isTrackLoading = (trackId: number) => 
    loadingTrackId === trackId || (isLoading && currentTrackId === trackId.toString());

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Window
          title={`${story.friend.displayName || story.friend.username || 'Friend'}.wav`}
          icon="🎵"
          style={styles.window}
          onClose={onClose}
        >
          <ScrollView style={styles.content}>
            {/* Current Track */}
            {story.currentTrack && (
              <View style={styles.currentTrackSection}>
                <Text style={styles.sectionTitle}>Now Playing</Text>
                {story.currentTrack.albumArtUrl && (
                  <Image
                    source={{ uri: story.currentTrack.albumArtUrl }}
                    style={styles.albumArt}
                  />
                )}
                <Text style={styles.trackName}>{story.currentTrack.name}</Text>
                <Text style={styles.artistName}>{story.currentTrack.artistName}</Text>
                
                <TrackActions
                  track={story.currentTrack}
                  onPlaySnippet={() => handlePlaySnippet(story.currentTrack!)}
                  isPlaying={isTrackPlaying(story.currentTrack.id)}
                  isLoading={isTrackLoading(story.currentTrack.id)}
                  onSave={() => {}}
                  onAddToPlaylist={() => {}}
                />

                <ReactionBar
                  reactions={{
                    total: 0,
                    countsByType: { LIKE: 0, FIRE: 0, WOW: 0, FUNNY: 0 },
                    currentUserReaction: null,
                  }}
                  targetType="TRACK"
                  targetId={story.currentTrack.id}
                />
              </View>
            )}

            {/* Recent Tracks */}
            {story.recentTracks.length > 0 && (
              <View style={styles.recentSection}>
                <Text style={styles.sectionTitle}>Recent</Text>
                {story.recentTracks.slice(0, 3).map((track) => (
                  <TouchableOpacity
                    key={track.id}
                    style={styles.recentTrack}
                    onPress={() => handlePlaySnippet(track)}
                    disabled={isTrackLoading(track.id)}
                  >
                    <View style={styles.recentTrackInfo}>
                      <Text style={styles.recentTrackName}>{track.name}</Text>
                      <Text style={styles.recentArtistName}>{track.artistName}</Text>
                    </View>
                    {isTrackLoading(track.id) ? (
                      <ActivityIndicator size="small" color={colors.accentYellow} />
                    ) : (
                      <Text style={styles.playIcon}>
                        {isTrackPlaying(track.id) ? '⏸' : '▶'}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </ScrollView>
        </Window>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  window: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  content: {
    maxHeight: 500,
  },
  currentTrackSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingBottom: spacing.lg,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.borderLight,
  },
  sectionTitle: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: spacing.md,
  },
  albumArt: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.lg,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  trackName: {
    ...typography.titleMedium,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  artistName: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  recentSection: {
    gap: spacing.md,
  },
  recentTrack: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
  },
  recentTrackInfo: {
    flex: 1,
  },
  recentTrackName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  recentArtistName: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  playIcon: {
    fontSize: 20,
    marginLeft: spacing.md,
  },
});
