import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Window } from '../windows/Window';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';
import { spotifyApi } from '../../api/spotify';
import type { SpotifyPlaylistSummary } from '@shared/types/api';

interface PlaylistSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  trackId: string | null; // Spotify track ID, can be null for iTunes-only tracks
  trackName: string;
}

export function PlaylistSelectionModal({
  visible,
  onClose,
  trackId,
  trackName,
}: PlaylistSelectionModalProps) {
  const [playlists, setPlaylists] = useState<SpotifyPlaylistSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  // Check if Spotify features are available
  const hasSpotifyTrackId = !!trackId && trackId.length > 0;

  useEffect(() => {
    if (visible && hasSpotifyTrackId) {
      loadPlaylists();
    }
  }, [visible, hasSpotifyTrackId]);

  const loadPlaylists = async () => {
    try {
      setLoading(true);
      const response = await spotifyApi.getMyPlaylists();
      setPlaylists(response.playlists);
    } catch (error: any) {
      console.error('Error loading playlists:', error);
      Alert.alert('Error', 'Failed to load playlists. Make sure you have connected your Spotify account.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToLikedSongs = async () => {
    if (adding || !trackId) return;

    try {
      setAdding(true);
      await spotifyApi.saveTrack({ spotifyTrackId: trackId });
      Alert.alert('Saved!', `"${trackName}" has been added to your Liked Songs`);
      onClose();
    } catch (error: any) {
      console.error('Error saving track:', error);
      Alert.alert('Error', error.message || 'Failed to save track');
    } finally {
      setAdding(false);
    }
  };

  const handleAddToPlaylist = async (playlistId: string, playlistName: string) => {
    if (adding || !trackId) return;

    try {
      setAdding(true);
      await spotifyApi.addToPlaylist({
        spotifyPlaylistId: playlistId,
        spotifyTrackIds: [trackId],
      });
      Alert.alert('Added!', `"${trackName}" has been added to ${playlistName}`);
      onClose();
    } catch (error: any) {
      console.error('Error adding to playlist:', error);
      Alert.alert('Error', error.message || 'Failed to add to playlist');
    } finally {
      setAdding(false);
    }
  };

  // Show unavailable message if track doesn't have Spotify ID
  if (!hasSpotifyTrackId) {
    return (
      <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Window title="Save to Spotify" icon="💾" onClose={onClose} style={styles.window}>
              <View style={styles.unavailableContent}>
                <Text style={styles.unavailableIcon}>🎵</Text>
                <Text style={styles.unavailableTitle}>Not Available on Spotify</Text>
                <Text style={styles.unavailableText}>
                  "{trackName}" doesn't have a Spotify match, so it can't be saved to your Spotify library.
                </Text>
              </View>
            </Window>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Window title="Add to Playlist" icon="💾" onClose={onClose} style={styles.window}>
            <View style={styles.content}>
              <Text style={styles.trackName} numberOfLines={1}>
                {trackName}
              </Text>

              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color={colors.accentYellow} />
                </View>
              ) : (
                <ScrollView style={styles.playlistList} showsVerticalScrollIndicator={false}>
                  {/* Liked Songs */}
                  <TouchableOpacity
                    style={[styles.playlistItem, styles.likedSongs]}
                    onPress={handleSaveToLikedSongs}
                    disabled={adding}
                  >
                    <Text style={styles.playlistIcon}>💚</Text>
                    <View style={styles.playlistInfo}>
                      <Text style={styles.playlistName}>Liked Songs</Text>
                    </View>
                  </TouchableOpacity>

                  {/* User's Playlists */}
                  {playlists.map((playlist) => (
                    <TouchableOpacity
                      key={playlist.id}
                      style={styles.playlistItem}
                      onPress={() => handleAddToPlaylist(playlist.id, playlist.name)}
                      disabled={adding}
                    >
                      <Text style={styles.playlistIcon}>🎵</Text>
                      <View style={styles.playlistInfo}>
                        <Text style={styles.playlistName} numberOfLines={1}>
                          {playlist.name}
                        </Text>
                        <Text style={styles.playlistMeta}>{playlist.trackCount} tracks</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>
          </Window>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    width: '90%',
    height: '70%',
  },
  window: {
    height: '100%',
  },
  content: {
    gap: spacing.md,
    flex: 1,
    minHeight: 400,
  },
  trackName: {
    ...typography.titleSmall,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingBottom: spacing.sm,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.borderLight,
  },
  loadingContainer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  playlistList: {
    flex: 1,
    marginBottom: spacing.sm,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  likedSongs: {
    backgroundColor: colors.accentYellow + '20',
    borderColor: colors.accentYellow,
  },
  playlistIcon: {
    fontSize: 24,
  },
  playlistInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  playlistName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  playlistMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  unavailableContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  unavailableIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  unavailableTitle: {
    ...typography.titleSmall,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  unavailableText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
