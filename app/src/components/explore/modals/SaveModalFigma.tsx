import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { spotifyApi } from '../../../api/spotify';
import { colors, spacing } from '../../../theme';

interface SaveModalFigmaProps {
  visible: boolean;
  onClose: () => void;
  spotifyTrackId: string;
  trackName: string;
  onSaveSuccess?: () => void;
}

export function SaveModalFigma({
  visible,
  onClose,
  spotifyTrackId,
  trackName,
  onSaveSuccess,
}: SaveModalFigmaProps) {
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

  const handleSaveToLiked = () => {
    saveMutation.mutate();
  };

  const handleAddToPlaylist = (playlistId: string) => {
    addToPlaylistMutation.mutate(playlistId);
  };

  const playlists = playlistsData?.playlists || [];

  // Prepare list items: Liked Songs + Playlists
  const listItems = [
    { id: 'liked', name: 'Liked Songs', isLiked: true },
    ...playlists.map(p => ({ id: p.id, name: p.name, isLiked: false })),
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerText}>LISTN</Text>
          </View>

          {/* Modal Title */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Add To Spotify</Text>
          </View>

          {/* List Container */}
          <View style={styles.listContainer}>
            {playlistsLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={colors.textSecondary} />
                <Text style={styles.loadingText}>Loading playlists...</Text>
              </View>
            ) : (
              <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {listItems.map((item, index) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.listItem,
                      index < listItems.length - 1 && styles.listItemBorder,
                    ]}
                    onPress={() => 
                      item.isLiked 
                        ? handleSaveToLiked() 
                        : handleAddToPlaylist(item.id)
                    }
                    activeOpacity={0.7}
                    disabled={saveMutation.isPending || addToPlaylistMutation.isPending}
                  >
                    {/* Cyan "A" Icon */}
                    <View style={styles.iconContainer}>
                      <Text style={styles.iconText}>A</Text>
                    </View>
                    
                    {/* List Item Text */}
                    <Text style={styles.listItemText} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {saveMutation.isError && (
            <Text style={styles.errorText}>Failed to save track</Text>
          )}
          {addToPlaylistMutation.isError && (
            <Text style={styles.errorText}>Failed to add to playlist</Text>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
  },
  modal: {
    flex: 1,
    backgroundColor: colors.modalBackground,  // #E8E8E8
  },
  header: {
    paddingTop: 16,
    paddingBottom: 12,
    alignItems: 'center',
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textPrimary,
  },
  titleContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  listContainer: {
    marginHorizontal: 16,
    backgroundColor: colors.cardBackground,  // White
    borderRadius: 8,
    overflow: 'hidden',
    maxHeight: 400,
  },
  list: {
    flex: 1,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  listItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',  // Figma spec separator
  },
  iconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accentCyan,  // #00CED1 cyan
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textWhite,
  },
  listItemText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    textAlign: 'center',
    marginTop: 8,
    marginHorizontal: 16,
  },
});

