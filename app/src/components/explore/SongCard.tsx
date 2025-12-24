import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring,
  interpolate 
} from 'react-native-reanimated';
import { ExploreCard, TrackSummary } from '@shared/types/api';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

interface SongCardProps {
  card: ExploreCard;
  isPlaying: boolean;
  onAlbumArtPress: () => void;
  onSwipeUp?: () => void;
}

/**
 * Get display context for an explore card
 */
function getCardContext(card: ExploreCard): string {
  switch (card.type) {
    case 'SOTD':
      return `${card.author.displayName || card.author.username}'s Song of the Day`;
    case 'SEASON':
      return `${card.author.displayName || card.author.username}'s ${card.title || 'Season'}`;
    case 'TRENDING':
      return 'Trending Now with Friends';
    case 'BREAKING_OUT':
      return 'Breaking Out';
    case 'GAME_HIGHLIGHT':
      return 'Daily Game Highlights';
    default:
      return 'Explore';
  }
}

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

export function SongCard({ card, isPlaying, onAlbumArtPress, onSwipeUp }: SongCardProps) {
  const track = getCardTrack(card);
  const context = getCardContext(card);
  const scale = useSharedValue(1);

  if (!track) {
    return null;
  }

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <View style={styles.container}>
      {/* Context Label */}
      <View style={styles.contextContainer}>
        <Text style={styles.contextText}>{context}</Text>
      </View>

      {/* Album Art with Play Indicator */}
      <Animated.View style={[styles.albumArtContainer, animatedStyle]}>
        <Pressable
          onPress={onAlbumArtPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.albumArtPressable}
        >
          {track.albumArtUrl ? (
            <Image
              source={{ uri: track.albumArtUrl }}
              style={styles.albumArt}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.albumArt, styles.placeholderArt]}>
              <Text style={styles.placeholderIcon}>🎵</Text>
            </View>
          )}
          
          {/* Play/Pause Overlay */}
          {isPlaying && (
            <LinearGradient
              colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']}
              style={styles.playOverlay}
            >
              <View style={styles.playIndicator}>
                <View style={styles.soundWave}>
                  <View style={[styles.bar, styles.bar1]} />
                  <View style={[styles.bar, styles.bar2]} />
                  <View style={[styles.bar, styles.bar3]} />
                  <View style={[styles.bar, styles.bar4]} />
                </View>
                <Text style={styles.nowPlayingText}>Now Playing</Text>
              </View>
            </LinearGradient>
          )}

          {/* Window Chrome Border */}
          <View style={styles.windowBorder} />
        </Pressable>
      </Animated.View>

      {/* Track Info */}
      <View style={styles.trackInfo}>
        <Text style={styles.trackName} numberOfLines={2}>
          {track.name}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {track.artistName}
        </Text>
        {track.albumName && (
          <Text style={styles.albumName} numberOfLines={1}>
            {track.albumName}
          </Text>
        )}
      </View>

      {/* Swipe Up Indicator */}
      {onSwipeUp && (
        <TouchableOpacity 
          style={styles.swipeIndicator}
          onPress={onSwipeUp}
          activeOpacity={0.7}
        >
          <Text style={styles.swipeText}>Swipe up for details</Text>
          <Text style={styles.swipeIcon}>⌃</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  contextContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.lg,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 0,
  },
  contextText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  albumArtContainer: {
    marginBottom: spacing.lg,
  },
  albumArtPressable: {
    position: 'relative',
  },
  albumArt: {
    width: 280,
    height: 280,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.windowBg,
  },
  placeholderArt: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.borderLight,
  },
  placeholderIcon: {
    fontSize: 64,
  },
  windowBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: borderRadius.xl,
    borderWidth: borderWidth.thick,
    borderColor: colors.border,
    borderTopColor: colors.windowHighlight,
    borderLeftColor: colors.windowHighlight,
    borderRightColor: colors.windowShadow,
    borderBottomColor: colors.windowShadow,
    pointerEvents: 'none',
  },
  playOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    borderBottomLeftRadius: borderRadius.xl,
    borderBottomRightRadius: borderRadius.xl,
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  playIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  soundWave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 20,
  },
  bar: {
    width: 3,
    backgroundColor: colors.accentYellow,
    borderRadius: 2,
  },
  bar1: {
    height: 12,
  },
  bar2: {
    height: 20,
  },
  bar3: {
    height: 16,
  },
  bar4: {
    height: 10,
  },
  nowPlayingText: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '600',
  },
  trackInfo: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    maxWidth: '100%',
  },
  trackName: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  artistName: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  albumName: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
  },
  swipeIndicator: {
    marginTop: spacing.lg,
    alignItems: 'center',
    opacity: 0.6,
  },
  swipeText: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  swipeIcon: {
    fontSize: 20,
    color: colors.textMuted,
  },
});

