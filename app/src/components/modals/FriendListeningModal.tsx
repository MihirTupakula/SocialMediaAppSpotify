import React from 'react';
import { View, Text, Image, StyleSheet, Modal, ScrollView, TouchableOpacity } from 'react-native';
import { FriendStory, StoryTrack } from '@shared/types/api';
import { Window } from '../windows/Window';
import { TrackActions } from '../explore/TrackActions';
import { ReactionBar } from '../explore/ReactionBar';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

interface FriendListeningModalProps {
  story: FriendStory;
  visible: boolean;
  onClose: () => void;
}

export function FriendListeningModal({ story, visible, onClose }: FriendListeningModalProps) {
  const { playSnippet, isPlaying, currentTrackId } = useAudioPlayer();

  const handlePlaySnippet = (track: StoryTrack) => {
    playSnippet(track.previewUrl, track.id.toString(), track.highlightStartMs || undefined);
  };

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
                  >
                    <View style={styles.recentTrackInfo}>
                      <Text style={styles.recentTrackName}>{track.name}</Text>
                      <Text style={styles.recentArtistName}>{track.artistName}</Text>
                    </View>
                    <ReactionBar
                      reactions={{
                        total: 0,
                        countsByType: { LIKE: 0, FIRE: 0, WOW: 0, FUNNY: 0 },
                        currentUserReaction: null,
                      }}
                      targetType="TRACK"
                      targetId={track.id}
                    />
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
});

