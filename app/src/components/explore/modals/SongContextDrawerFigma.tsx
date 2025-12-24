import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { ExploreCard, TrackSummary } from '@shared/types/api';
import { colors, spacing, typography } from '../../../theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SongContextDrawerFigmaProps {
  visible: boolean;
  onClose: () => void;
  card: ExploreCard | null;
  track: TrackSummary | null;
  onPlayPress: () => void;
  isPlaying: boolean;
}

function getCardContext(card: ExploreCard | null): string {
  if (!card) return '';
  
  switch (card.type) {
    case 'SOTD':
      const author = card.author.displayName || card.author.username;
      return `${author} is listening now`;
    case 'TRENDING':
      return 'Trending Now';
    case 'BREAKING_OUT':
      return 'Breaking Out';
    default:
      return 'Explore';
  }
}

export function SongContextDrawerFigma({
  visible,
  onClose,
  card,
  track,
  onPlayPress,
  isPlaying,
}: SongContextDrawerFigmaProps) {
  if (!track || !card) {
    return null;
  }

  const context = getCardContext(card);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        {/* Drawer slides from top per Figma spec */}
        <Animated.View 
          entering={SlideInDown.duration(400)}
          style={styles.drawer}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerText}>LISTN</Text>
            </View>

            {/* Content */}
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
              {/* Card with horizontal layout - same as collapsed but 140x140px art */}
              <View style={styles.cardContainer}>
                <View style={styles.mainContent}>
                  {/* Album Art - 140x140px in expanded state */}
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

                  {/* Track Info */}
                  <View style={styles.infoContainer}>
                    <Text style={styles.albumTitle} numberOfLines={1}>
                      {track.albumName || 'Unknown Album'}
                    </Text>
                    
                    <Text style={styles.trackName} numberOfLines={1}>
                      {track.name}
                    </Text>
                    
                    <Text style={styles.artistName} numberOfLines={1}>
                      {track.artistName}
                    </Text>
                    
                    {/* Context Pill */}
                    <View style={styles.contextPill}>
                      <Text style={styles.contextText}>{context}</Text>
                    </View>
                  </View>
                </View>

                {/* Play Button */}
                <TouchableOpacity
                  style={styles.playButton}
                  onPress={onPlayPress}
                  activeOpacity={0.7}
                >
                  <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶'}</Text>
                </TouchableOpacity>

                {/* Context Text Area */}
                <View style={styles.contextSection}>
                  <Text style={styles.contextBodyText}>
                    {card.type === 'SOTD' && card.caption 
                      ? card.caption 
                      : 'Some Text? Expanded reactions? Comments? Caption?'}
                  </Text>
                </View>

                {/* Reactions */}
                <View style={styles.reactionsSection}>
                  <Text style={styles.reactionsLabel}>Reactions</Text>
                  <Text style={styles.noReactions}>No reactions yet</Text>
                </View>
              </View>
            </ScrollView>

            {/* Close button */}
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',  // Top-aligned per Figma
  },
  drawer: {
    backgroundColor: colors.drawerBackground,  // #F5F5F5
    minHeight: SCREEN_HEIGHT * 0.8,
    maxHeight: SCREEN_HEIGHT * 0.95,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textPrimary,
  },
  content: {
    flex: 1,
  },
  cardContainer: {
    margin: 16,
    backgroundColor: colors.cardBackground,
    borderRadius: 8,
    padding: 16,
  },
  mainContent: {
    flexDirection: 'row',
  },
  albumArtContainer: {
    marginRight: 16,
  },
  albumArt: {
    width: 140,  // Figma spec: 140x140px in expanded state
    height: 140,
    borderRadius: 4,
  },
  placeholderArt: {
    backgroundColor: colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: {
    fontSize: 48,
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  albumTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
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
    marginBottom: 12,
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
    marginTop: 16,
    alignSelf: 'center',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 28,
    color: colors.playButton,
  },
  contextSection: {
    marginTop: 20,
  },
  contextBodyText: {
    fontSize: 13,
    color: colors.textLabel,
    lineHeight: 18,
  },
  reactionsSection: {
    marginTop: 20,
  },
  reactionsLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textLabel,
    marginBottom: 8,
  },
  noReactions: {
    fontSize: 12,
    color: colors.textMuted,
  },
  closeButton: {
    margin: 16,
    padding: 12,
    backgroundColor: colors.cardBackground,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});

