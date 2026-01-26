import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Window } from '../windows/Window';
import { Y2KButton } from '../buttons/Y2KButton';
import { TagSelector } from '../explore/TagSelector';
import { musicApi, MusicTrack } from '../../api/music';
import { postsApi } from '../../api/posts';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';
import { SOTDTagId } from '@shared/types/api';

interface CreateSOTDModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onPostingStart?: () => void;
}

export function CreateSOTDModal({ visible, onClose, onSuccess, onPostingStart }: CreateSOTDModalProps) {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MusicTrack[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<MusicTrack | null>(null);
  const [caption, setCaption] = useState('');
  const [selectedTag, setSelectedTag] = useState<SOTDTagId | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      setIsSearching(true);
      // Use iTunes search (no authentication required)
      const response = await musicApi.searchTracks(query, 10);
      setSearchResults(response.tracks);
    } catch (error: any) {
      console.error('Error searching tracks:', error);
      // Don't show error alert for search - just show no results
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectTrack = (track: MusicTrack) => {
    setSelectedTrack(track);
    setSearchResults([]);
    setSearchQuery('');
  };

  const handleSubmit = async () => {
    if (!selectedTrack) {
      Alert.alert('Error', 'Please select a track');
      return;
    }

    try {
      setIsSubmitting(true);
      onPostingStart?.();

      // Create SOTD using iTunes track data
      await postsApi.createSOTD({
        itunesTrackId: selectedTrack.id,
        trackData: {
          name: selectedTrack.name,
          artistName: selectedTrack.artists.map(a => a.name).join(', '),
          albumName: selectedTrack.album.name,
          previewUrl: selectedTrack.preview_url,
          artworkUrl: selectedTrack.album.images[0]?.url || '',
          durationMs: selectedTrack.duration_ms,
          genre: selectedTrack.genre,
        },
        caption: caption.trim() || undefined,
        tag: selectedTag || undefined,
      });

      // Reset form
      setSelectedTrack(null);
      setCaption('');
      setSelectedTag(null);
      setSearchQuery('');
      setSearchResults([]);

      // Close modal immediately
      onClose();

      // Show success message
      Alert.alert('Success!', 'Your Song of the Day has been posted');

      // Invalidate and refetch feed in background (don't await)
      queryClient.invalidateQueries({ queryKey: ['explore', 'feed'] });

      onSuccess?.();
    } catch (error: any) {
      console.error('Error creating SOTD:', error);
      Alert.alert('Error', error.message || 'Failed to create post');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSelectedTrack(null);
    setCaption('');
    setSelectedTag(null);
    setSearchQuery('');
    setSearchResults([]);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalContent}>
          <Window title="Create SOTD.exe" icon="🎵" style={styles.window} onClose={handleClose}>
            <View style={styles.content}>
              {/* Selected Track Display */}
              {selectedTrack ? (
                <View style={styles.selectedTrackContainer}>
                  <View style={styles.selectedTrack}>
                    <Image
                      source={{ uri: selectedTrack.album.images[0]?.url }}
                      style={styles.selectedAlbumArt}
                    />
                    <View style={styles.selectedTrackInfo}>
                      <Text style={styles.selectedTrackName} numberOfLines={1}>
                        {selectedTrack.name}
                      </Text>
                      <Text style={styles.selectedArtistName} numberOfLines={1}>
                        {selectedTrack.artists.map((a) => a.name).join(', ')}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedTrack(null)}>
                      <Text style={styles.removeButton}>✕</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Tag Selector */}
                  <TagSelector
                    selectedTag={selectedTag}
                    onSelectTag={setSelectedTag}
                  />

                  {/* Caption Input */}
                  <TextInput
                    style={styles.captionInput}
                    placeholder="Add a caption (optional)..."
                    placeholderTextColor={colors.textMuted}
                    value={caption}
                    onChangeText={setCaption}
                    multiline
                    maxLength={280}
                  />

                  {/* Submit Button */}
                  <Y2KButton
                    title={isSubmitting ? 'Posting...' : 'Post SOTD'}
                    onPress={handleSubmit}
                    variant="primary"
                    disabled={isSubmitting}
                  />
                </View>
              ) : (
                <>
                  {/* Search Input */}
                  <View style={styles.searchContainer}>
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search for a track..."
                      placeholderTextColor={colors.textMuted}
                      value={searchQuery}
                      onChangeText={handleSearch}
                      autoFocus
                    />
                    {isSearching && (
                      <ActivityIndicator
                        size="small"
                        color={colors.accentYellow}
                        style={styles.searchSpinner}
                      />
                    )}
                  </View>

                  {/* Search Results */}
                  {searchResults.length > 0 && (
                    <FlatList
                      data={searchResults}
                      keyExtractor={(item) => item.id}
                      style={styles.resultsList}
                      contentContainerStyle={styles.resultsListContent}
                      showsVerticalScrollIndicator={true}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={styles.resultItem}
                          onPress={() => handleSelectTrack(item)}
                        >
                          <Image
                            source={{ uri: item.album.images[0]?.url }}
                            style={styles.resultAlbumArt}
                          />
                          <View style={styles.resultInfo}>
                            <Text style={styles.resultTrackName} numberOfLines={1}>
                              {item.name}
                            </Text>
                            <Text style={styles.resultArtistName} numberOfLines={1}>
                              {item.artists.map((a) => a.name).join(', ')}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    />
                  )}

                  {searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
                    <Text style={styles.noResults}>No tracks found</Text>
                  )}
                </>
              )}
            </View>
          </Window>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    height: '75%',
  },
  window: {
    height: '100%',
  },
  content: {
    flex: 1,
    gap: spacing.md,
  },
  searchContainer: {
    position: 'relative',
  },
  searchInput: {
    ...typography.bodyMedium,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
  },
  searchSpinner: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
  },
  resultsList: {
    flex: 1,
  },
  resultsListContent: {
    paddingBottom: spacing.md,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    gap: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  resultAlbumArt: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.sm,
  },
  resultInfo: {
    flex: 1,
  },
  resultTrackName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  resultArtistName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  noResults: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.xl,
  },
  selectedTrackContainer: {
    gap: spacing.md,
  },
  selectedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.accentYellow,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
  },
  selectedAlbumArt: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
  },
  selectedTrackInfo: {
    flex: 1,
  },
  selectedTrackName: {
    ...typography.bodyLarge,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  selectedArtistName: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  removeButton: {
    ...typography.titleMedium,
    color: colors.textPrimary,
    padding: spacing.sm,
  },
  captionInput: {
    ...typography.bodyMedium,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
