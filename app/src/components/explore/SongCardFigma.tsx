import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring,
} from 'react-native-reanimated';
import { ExploreCard, TrackSummary } from '@shared/types/api';
import { colors, spacing } from '../../theme';

interface SongCardFigmaProps {
  card: ExploreCard;
  isPlaying: boolean;
  onPlayPress: () => void;
  onExpand: () => void;
}

/**
 * Get display context for an explore card
 */
function getCardContext(card: ExploreCard): string {
  switch (card.type) {
    case 'SOTD':
      const author = card.author.displayName || card.author.username;
      return `${author} is listening now`;
    case 'SEASON':
      return `${card.author.displayName || card.author.username}'s ${card.title || 'Season'}`;
    case 'TRENDING':
      return 'Trending Now';
    case 'BREAKING_OUT':
      return 'Breaking Out';
    case 'GAME_HIGHLIGHT':
      return 'Game Highlight';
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

/**
 * Get reaction avatars (stub - would come from API)
 */
function getReactionAvatars(card: ExploreCard) {
  // In real implementation, this would come from card.reactions
  // For now, return empty array
  return [];
}

export function SongCardFigma({ card, isPlaying, onPlayPress, onExpand }: SongCardFigmaProps) {
  const track = getCardTrack(card);
  const context = getCardContext(card);
  const reactionAvatars = getReactionAvatars(card);
  const scale = useSharedValue(1);

  if (!track) {
    return null;
  }

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      {/* Main horizontal layout: Album Art + Info */}
      <View style={styles.mainContent}>
        {/* Album Art - 80x80px */}
        <View style={styles.albumArtContainer}>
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
        </View>

        {/* Track Info - Right side */}
        <View style={styles.infoContainer}>
          {/* Album Title (bold, larger) */}
          <Text style={styles.albumTitle} numberOfLines={1}>
            {track.albumName || 'Unknown Album'}
          </Text>
          
          {/* Track Name */}
          <Text style={styles.trackName} numberOfLines={1}>
            {track.name}
          </Text>
          
          {/* Artist Name */}
          <Text style={styles.artistName} numberOfLines={1}>
            {track.artistName}
          </Text>
          
          {/* Context Pill - Gray background */}
          <View style={styles.contextPill}>
            <Text style={styles.contextText}>{context}</Text>
          </View>
        </View>
      </View>

      {/* Play Button - Centered */}
      <TouchableOpacity
        style={styles.playButton}
        onPress={onPlayPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.7}
      >
        <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶'}</Text>
      </TouchableOpacity>

      {/* Reactions Section */}
      <View style={styles.reactionsSection}>
        <Text style={styles.reactionsLabel}>Reactions</Text>
        
        <View style={styles.reactionsContent}>
          {/* Avatar Stack */}
          {reactionAvatars.length > 0 ? (
            <View style={styles.avatarStack}>
              {reactionAvatars.slice(0, 3).map((avatar, index) => (
                <Image
                  key={index}
                  source={{ uri: avatar }}
                  style={[
                    styles.avatar,
                    index > 0 && styles.avatarOverlap,
                  ]}
                />
              ))}
              
              {/* +X Indicator */}
              {reactionAvatars.length > 3 && (
                <Text style={styles.avatarCount}>
                  +{reactionAvatars.length - 3}
                </Text>
              )}
            </View>
          ) : (
            <Text style={styles.noReactions}>No reactions yet</Text>
          )}
        </View>
      </View>

      {/* Expand Chevron - Centered at bottom */}
      <TouchableOpacity
        style={styles.expandButton}
        onPress={onExpand}
        activeOpacity={0.7}
      >
        <Text style={styles.chevronIcon}>▼</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cardBackground,
    borderRadius: 8,
    padding: 16,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  mainContent: {
    flexDirection: 'row',
  },
  albumArtContainer: {
    marginRight: 12,
  },
  albumArt: {
    width: 80,
    height: 80,
    borderRadius: 4,
  },
  placeholderArt: {
    backgroundColor: colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: {
    fontSize: 32,
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  albumTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  trackName: {
    fontSize: 14,
    fontWeight: '400',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  artistName: {
    fontSize: 14,
    fontWeight: '400',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  contextPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.pillBackground,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  contextText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.pillText,
  },
  playButton: {
    marginTop: 12,
    alignSelf: 'center',
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 20,
    color: colors.playButton,
  },
  reactionsSection: {
    marginTop: 16,
  },
  reactionsLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textLabel,
    marginBottom: 6,
  },
  reactionsContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.cardBackground,
  },
  avatarOverlap: {
    marginLeft: -8, // Critical: -8px overlap per Figma spec
  },
  avatarCount: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 6,
  },
  noReactions: {
    fontSize: 12,
    color: colors.textMuted,
  },
  expandButton: {
    marginTop: 12,
    alignSelf: 'center',
    paddingVertical: 4,
  },
  chevronIcon: {
    fontSize: 16,
    color: colors.textSecondary,
  },
});

