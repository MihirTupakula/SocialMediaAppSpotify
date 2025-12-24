import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Window } from '../../components/windows/Window';
import { StoriesBar } from '../../components/explore/StoriesBar';
import { SongCard } from '../../components/explore/SongCard';
import { ClickWheel } from '../../components/explore/ClickWheel';
import { SongContextDrawer } from '../../components/explore/modals/SongContextDrawer';
import { SaveModal } from '../../components/explore/modals/SaveModal';
import { FriendListeningModal } from '../../components/modals/FriendListeningModal';
import { useExploreStories } from '../../hooks/useExploreStories';
import { useExploreFeed } from '../../hooks/useExploreFeed';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { FriendStory, ExploreCard, TrackSummary } from '@shared/types/api';
import { postsApi } from '../../api/posts';
import { colors, spacing, typography } from '../../theme';

/**
 * Get the primary track from a card
 */
function getCardTrack(card: ExploreCard): TrackSummary | null {
  switch (card.type) {
    case 'SOTD':
      return card.track;
    case 'SEASON':
      return card.tracks[0] || null;
    case 'TRENDING':
      return card.tracks[0] || null;
    case 'BREAKING_OUT':
      return card.tracks[0] || null;
    case 'GAME_HIGHLIGHT':
      return card.mostGuessedTrack || card.mostMissedTrack || null;
    default:
      return null;
  }
}

export function ExploreScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedStory, setSelectedStory] = useState<FriendStory | null>(null);
  const [showContextDrawer, setShowContextDrawer] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  
  const { data: storiesData, isLoading: storiesLoading, refetch: refetchStories } = useExploreStories();
  const { data: feedData, isLoading: feedLoading, refetch: refetchFeed } = useExploreFeed();
  const { isPlaying, currentTrackId, playSnippet, stop } = useAudioPlayer();

  const stories = storiesData?.stories || [];
  const cards = feedData?.cards || [];
  const currentCard = cards[currentIndex] || null;
  const currentTrack = currentCard ? getCardTrack(currentCard) : null;

  const handleRotate = async (direction: 'clockwise' | 'counterclockwise') => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      // Haptics not available
    }

    if (direction === 'clockwise') {
      // Next song
      setCurrentIndex((prev) => (prev + 1) % Math.max(cards.length, 1));
    } else {
      // Previous song
      setCurrentIndex((prev) => (prev - 1 + cards.length) % Math.max(cards.length, 1));
    }

    // Stop current playback when changing songs
    if (isPlaying) {
      await stop();
    }
  };

  const handleCenterPress = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e) {
      // Haptics not available
    }

    if (!currentTrack) return;

    // Toggle play/pause
    await playSnippet(
      currentTrack.previewUrl,
      currentTrack.spotifyTrackId,
      currentTrack.highlightStartMs || 0
    );
  };

  const handleTopPress = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e) {
      // Haptics not available
    }

    setShowContextDrawer(true);
  };

  const handleRightPress = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e) {
      // Haptics not available
    }

    setShowSaveModal(true);
  };

  const handleBottomPress = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e) {
      // Haptics not available
    }

    if (!currentTrack) return;

    // Post as SOTD
    Alert.alert(
      'Post as Song of the Day',
      'Add a caption for your SOTD? (optional)',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Post without caption',
          onPress: () => handlePostSOTD(currentTrack.spotifyTrackId, null),
        },
        {
          text: 'Add caption',
          onPress: () => {
            // For now, post without caption. Full implementation would show a caption input modal
            handlePostSOTD(currentTrack.spotifyTrackId, null);
          },
        },
      ]
    );
  };

  const handlePostSOTD = async (spotifyTrackId: string, caption: string | null) => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      const response = await postsApi.createSOTD({
        spotifyTrackId,
        caption: caption || undefined,
      });

      if (response.success) {
        Alert.alert('Success!', 'Your Song of the Day has been posted');
        await refetchFeed();
      } else {
        Alert.alert('Error', response.error || 'Failed to post SOTD');
      }
    } catch (error: any) {
      console.error('Error posting SOTD:', error);
      Alert.alert('Error', error.response?.data?.error || 'Failed to post SOTD');
    }
  };

  const handleSaveSuccess = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      // Haptics not available
    }
    Alert.alert('Saved!', 'Track saved to your Spotify library');
  };

  if (feedLoading) {
    return (
      <LinearGradient
        colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
        style={styles.container}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accentYellow} />
          <Text style={styles.loadingText}>Loading your explore feed...</Text>
        </View>
      </LinearGradient>
    );
  }

  if (!currentCard || !currentTrack) {
    return (
      <LinearGradient
        colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
        style={styles.container}
      >
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No songs to explore right now</Text>
          <Text style={styles.emptySubtext}>Check back soon!</Text>
        </View>
      </LinearGradient>
    );
  }

  const isCurrentTrackPlaying = isPlaying && currentTrackId === currentTrack.spotifyTrackId;

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <Window title="Explore.exe" icon="🔍" style={styles.window}>
        {/* Stories Bar */}
        {storiesLoading ? (
          <View style={styles.storiesLoading}>
            <ActivityIndicator size="small" color={colors.accentYellow} />
          </View>
        ) : (
          <StoriesBar
            stories={stories}
            onStoryPress={(story) => setSelectedStory(story)}
          />
        )}

        {/* Divider */}
        <View style={styles.divider} />

        {/* Song Card */}
        <View style={styles.cardContainer}>
          <SongCard
            card={currentCard}
            isPlaying={isCurrentTrackPlaying}
            onAlbumArtPress={handleCenterPress}
            onSwipeUp={() => setShowContextDrawer(true)}
          />
        </View>

        {/* Click Wheel */}
        <View style={styles.wheelContainer}>
          <ClickWheel
            onRotate={handleRotate}
            onCenterPress={handleCenterPress}
            onTopPress={handleTopPress}
            onRightPress={handleRightPress}
            onBottomPress={handleBottomPress}
            centerIcon={isCurrentTrackPlaying ? '⏸' : '▶'}
            centerLabel={isCurrentTrackPlaying ? 'Pause' : 'Play'}
          />
        </View>

        {/* Track Counter */}
        <View style={styles.counterContainer}>
          <Text style={styles.counterText}>
            {currentIndex + 1} of {cards.length}
          </Text>
        </View>
      </Window>

      {/* Context Drawer */}
      <SongContextDrawer
        visible={showContextDrawer}
        onClose={() => setShowContextDrawer(false)}
        card={currentCard}
        track={currentTrack}
        onSave={() => {
          setShowContextDrawer(false);
          setShowSaveModal(true);
        }}
        onAddToPlaylist={() => {
          setShowContextDrawer(false);
          setShowSaveModal(true);
        }}
        onPostAsSOTD={() => {
          setShowContextDrawer(false);
          if (currentTrack) {
            handlePostSOTD(currentTrack.spotifyTrackId, null);
          }
        }}
      />

      {/* Save Modal */}
      {currentTrack && (
        <SaveModal
          visible={showSaveModal}
          onClose={() => setShowSaveModal(false)}
          spotifyTrackId={currentTrack.spotifyTrackId}
          trackName={currentTrack.name}
          onSaveSuccess={handleSaveSuccess}
        />
      )}

      {/* Friend Listening Modal */}
      {selectedStory && (
        <FriendListeningModal
          story={selectedStory}
          visible={!!selectedStory}
          onClose={() => setSelectedStory(null)}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  window: {
    flex: 1,
    margin: spacing.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
  },
  emptyText: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtext: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  storiesLoading: {
    padding: spacing.md,
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  wheelContainer: {
    paddingVertical: spacing.lg,
  },
  counterContainer: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  counterText: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
