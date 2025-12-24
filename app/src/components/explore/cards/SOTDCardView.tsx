import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { SOTDCard } from '@shared/types/api';
import { Window } from '../../windows/Window';
import { ReactionBar } from '../ReactionBar';
import { TrackActions } from '../TrackActions';
import { SaveModal } from '../modals/SaveModal';
import { useAudioPlayer } from '../../../hooks/useAudioPlayer';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../../theme';

interface SOTDCardViewProps {
  card: SOTDCard;
}

export function SOTDCardView({ card }: SOTDCardViewProps) {
  const [showSaveModal, setShowSaveModal] = useState(false);
  const { isPlaying, currentTrackId, playSnippet } = useAudioPlayer();
  
  const isThisTrackPlaying = isPlaying && currentTrackId === card.track.spotifyTrackId;

  const handlePlaySnippet = () => {
    playSnippet(
      card.track.previewUrl,
      card.track.spotifyTrackId,
      card.track.highlightStartMs || 0
    );
  };

  const handleSave = () => {
    setShowSaveModal(true);
  };

  const handleAddToPlaylist = () => {
    setShowSaveModal(true);
  };

  return (
    <>
      <Window title={`SOTD.exe`} icon="🎵" style={styles.card}>
        <View style={styles.content}>
          {/* Author */}
          <View style={styles.authorRow}>
            <Text style={styles.authorName}>
              {card.author.displayName || card.author.username || 'Unknown'}
            </Text>
            <Text style={styles.postType}>Song of the Day</Text>
          </View>

          {/* Track Info */}
          <View style={styles.trackRow}>
            {card.track.albumArtUrl && (
              <Image
                source={{ uri: card.track.albumArtUrl }}
                style={styles.albumArt}
              />
            )}
            <View style={styles.trackInfo}>
              <Text style={styles.trackName} numberOfLines={1}>
                {card.track.name}
              </Text>
              <Text style={styles.artistName} numberOfLines={1}>
                {card.track.artistName}
              </Text>
              {card.caption && (
                <Text style={styles.caption} numberOfLines={2}>
                  {card.caption}
                </Text>
              )}
            </View>
          </View>

          {/* Actions */}
          <TrackActions
            track={card.track}
            onPlaySnippet={handlePlaySnippet}
            onSave={handleSave}
            onAddToPlaylist={handleAddToPlaylist}
          />

          {/* Reactions */}
          <ReactionBar
            reactions={card.reactions}
            targetType="TRACK"
            targetId={card.track.id}
          />
        </View>
      </Window>

      {/* Save Modal */}
      <SaveModal
        visible={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        spotifyTrackId={card.track.spotifyTrackId}
        trackName={card.track.name}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  content: {
    gap: spacing.md,
  },
  authorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  postType: {
    ...typography.caption,
    color: colors.textMuted,
  },
  trackRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  albumArt: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  trackInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  trackName: {
    ...typography.titleSmall,
    color: colors.textPrimary,
  },
  artistName: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  caption: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});

