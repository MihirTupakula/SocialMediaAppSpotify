import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { spotifyApi } from '../../../api/spotify';
import { Y2KButton } from '../../buttons/Y2KButton';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../../theme';

interface SaveModalProps {
  visible: boolean;
  onClose: () => void;
  spotifyTrackId: string;
  trackName: string;
  onSaveSuccess?: () => void;
}

export function SaveModal({
  visible,
  onClose,
  spotifyTrackId,
  trackName,
  onSaveSuccess,
}: SaveModalProps) {
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('');

  // Fetch user's playlists
  const { data: playlistsData, isLoading: playlistsLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: () => spotifyApi.getMyPlaylists(),
    enabled: visible,
  });

  // Save to Liked Songs mutation
  const saveMutation = useMutation({
    mutationFn: () => spotifyApi.saveTrack({ spotifyTrackId }),
    onSuccess: () => {
      onSaveSuccess?.();
      onClose();
    },
  });

  // Add to playlist mutation
  const addToPlaylistMutation = useMutation({
    mutationFn: (playlistId: string) =>
      spotifyApi.addToPlaylist({
        spotifyPlaylistId: playlistId,
        spotifyTrackIds: [spotifyTrackId],
      }),
    onSuccess: () => {
      onSaveSuccess?.();
      onClose();
    },
  });

  // Create playlist mutation
  const createPlaylistMutation = useMutation({
    mutationFn: () =>
      spotifyApi.createPlaylist({
        name: newPlaylistName,
        description: newPlaylistDescription,
        spotifyTrackIds: [spotifyTrackId],
      }),
    onSuccess: () => {
      onSaveSuccess?.();
      setShowCreatePlaylist(false);
      setNewPlaylistName('');
      setNewPlaylistDescription('');
      onClose();
    },
  });

  const handleSaveToLiked = () => {
    saveMutation.mutate();
  };

  const handleAddToPlaylist = (playlistId: string) => {
    addToPlaylistMutation.mutate(playlistId);
  };

  const handleCreatePlaylist = () => {
    if (!newPlaylistName.trim()) return;
    createPlaylistMutation.mutate();
  };

  const playlists = playlistsData?.playlists || [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
          {/* Handle Bar */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Save Track</Text>
            <Text style={styles.trackName} numberOfLines={1}>
              {trackName}
            </Text>
          </View>

          {!showCreatePlaylist ? (
            <>
              {/* Quick Save to Liked Songs */}
              <View style={styles.section}>
                <Y2KButton
                  title="💚 Save to Liked Songs"
                  onPress={handleSaveToLiked}
                  variant="primary"
                  fullWidth
                  disabled={saveMutation.isPending}
                />
                {saveMutation.isPending && (
                  <ActivityIndicator size="small" color={colors.accentYellow} />
                )}
                {saveMutation.isError && (
                  <Text style={styles.errorText}>Failed to save track</Text>
                )}
              </View>

              {/* Playlists List */}
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Add to Playlist</Text>
                
                {playlistsLoading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={colors.accentYellow} />
                    <Text style={styles.loadingText}>Loading playlists...</Text>
                  </View>
                ) : (
                  <>
                    <ScrollView style={styles.playlistList} showsVerticalScrollIndicator={false}>
                      {playlists.map((playlist) => (
                        <TouchableOpacity
                          key={playlist.id}
                          style={styles.playlistItem}
                          onPress={() => handleAddToPlaylist(playlist.id)}
                          disabled={addToPlaylistMutation.isPending}
                        >
                          <View style={styles.playlistInfo}>
                            <Text style={styles.playlistName} numberOfLines={1}>
                              {playlist.name}
                            </Text>
                            <Text style={styles.playlistMeta}>
                              {playlist.trackCount} tracks
                              {playlist.isOwner && ' • Your playlist'}
                            </Text>
                          </View>
                          <Text style={styles.addIcon}>+</Text>
                        </TouchableOpacity>
                      ))}
                      
                      {playlists.length === 0 && (
                        <Text style={styles.emptyText}>No playlists found</Text>
                      )}
                    </ScrollView>

                    {addToPlaylistMutation.isError && (
                      <Text style={styles.errorText}>Failed to add to playlist</Text>
                    )}

                    <Y2KButton
                      title="➕ Create New Playlist"
                      onPress={() => setShowCreatePlaylist(true)}
                      variant="secondary"
                      fullWidth
                    />
                  </>
                )}
              </View>
            </>
          ) : (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Create New Playlist</Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Playlist Name *</Text>
                <TextInput
                  style={styles.input}
                  value={newPlaylistName}
                  onChangeText={setNewPlaylistName}
                  placeholder="My Awesome Playlist"
                  placeholderTextColor={colors.textMuted}
                  maxLength={100}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Description (optional)</Text>
                <TextInput
                  style={[styles.input, styles.inputMultiline]}
                  value={newPlaylistDescription}
                  onChangeText={setNewPlaylistDescription}
                  placeholder="Add a description..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={3}
                  maxLength={300}
                />
              </View>

              {createPlaylistMutation.isError && (
                <Text style={styles.errorText}>Failed to create playlist</Text>
              )}

              <View style={styles.buttonRow}>
                <Y2KButton
                  title="Cancel"
                  onPress={() => setShowCreatePlaylist(false)}
                  variant="secondary"
                  style={styles.halfButton}
                />
                <Y2KButton
                  title="Create"
                  onPress={handleCreatePlaylist}
                  variant="primary"
                  style={styles.halfButton}
                  disabled={!newPlaylistName.trim() || createPlaylistMutation.isPending}
                />
              </View>
            </View>
          )}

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
  modal: {
    backgroundColor: colors.windowBg,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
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
  trackName: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  section: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionLabel: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  loadingText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  playlistList: {
    maxHeight: 300,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
    marginBottom: spacing.sm,
  },
  playlistInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  playlistName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  playlistMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  addIcon: {
    fontSize: 24,
    color: colors.textSecondary,
  },
  emptyText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.xl,
  },
  inputContainer: {
    gap: spacing.xs,
  },
  inputLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  input: {
    ...typography.bodyMedium,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfButton: {
    flex: 1,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    textAlign: 'center',
  },
  closeButton: {
    margin: spacing.lg,
    marginTop: 0,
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

