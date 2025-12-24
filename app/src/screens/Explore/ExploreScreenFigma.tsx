import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Header } from '../../components/explore/Header';
import { SongCardFigma } from '../../components/explore/SongCardFigma';
import { ClickWheelFigma } from '../../components/explore/ClickWheelFigma';
import { SongContextDrawerFigma } from '../../components/explore/modals/SongContextDrawerFigma';
import { SaveModalFigma } from '../../components/explore/modals/SaveModalFigma';
import { useExploreFeed } from '../../hooks/useExploreFeed';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { ExploreCard, TrackSummary } from '@shared/types/api';
import { postsApi } from '../../api/posts';
import { colors, spacing } from '../../theme';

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

export function ExploreScreenFigma() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showContextDrawer, setShowContextDrawer] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  
  const { data: feedData, isLoading: feedLoading, refetch: refetchFeed } = useExploreFeed();
  const { isPlaying, currentTrackId, playSnippet, stop } = useAudioPlayer();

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

  const handlePlayPress = async () => {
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

    // Menu / SOTD action
    if (!currentTrack) return;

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
      ]
    );
  };

  const handleLeftPress = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e) {
      // Haptics not available
    }

    // React action (placeholder)
    Alert.alert('React', 'React feature coming soon');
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
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.textSecondary} />
        <Text style={styles.loadingText}>Loading your explore feed...</Text>
      </View>
    );
  }

  if (!currentCard || !currentTrack) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.emptyText}>No songs to explore right now</Text>
        <Text style={styles.emptySubtext}>Check back soon!</Text>
      </View>
    );
  }

  const isCurrentTrackPlaying = isPlaying && currentTrackId === currentTrack.spotifyTrackId;

  return (
    <View style={styles.container}>
      {/* Header - LISTN */}
      <Header />

      {/* Song Card - Collapsed state */}
      <View style={styles.cardContainer}>
        <SongCardFigma
          card={currentCard}
          isPlaying={isCurrentTrackPlaying}
          onPlayPress={handlePlayPress}
          onExpand={() => setShowContextDrawer(true)}
        />
      </View>

      {/* Click Wheel */}
      <View style={styles.wheelContainer}>
        <ClickWheelFigma
          mode={showSaveModal ? 'SAVE' : 'DEFAULT'}
          onRotate={handleRotate}
          onTopPress={handleTopPress}
          onRightPress={handleRightPress}
          onBottomPress={handleBottomPress}
          onLeftPress={showSaveModal ? () => setShowSaveModal(false) : handleLeftPress}
          isDimmed={showContextDrawer || showSaveModal}
        />
      </View>

      {/* Track Counter */}
      <View style={styles.counterContainer}>
        <Text style={styles.counterText}>
          {currentIndex + 1} of {cards.length}
        </Text>
      </View>

      {/* Context Drawer */}
      <SongContextDrawerFigma
        visible={showContextDrawer}
        onClose={() => setShowContextDrawer(false)}
        card={currentCard}
        track={currentTrack}
        onPlayPress={handlePlayPress}
        isPlaying={isCurrentTrackPlaying}
      />

      {/* Save Modal */}
      {currentTrack && (
        <SaveModalFigma
          visible={showSaveModal}
          onClose={() => setShowSaveModal(false)}
          spotifyTrackId={currentTrack.spotifyTrackId}
          trackName={currentTrack.name}
          onSaveSuccess={handleSaveSuccess}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.screenBackground,  // #E8E8E8 flat gray
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardContainer: {
    paddingHorizontal: 16,  // Figma spec: 16px margin
    marginTop: 8,
  },
  wheelContainer: {
    marginTop: 20,  // Figma spec: 20px margin from card
    alignItems: 'center',
  },
  counterContainer: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  counterText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});

