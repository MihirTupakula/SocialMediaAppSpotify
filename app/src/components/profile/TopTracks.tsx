import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { TopTrack } from '../../api/profile';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';

interface TopTracksProps {
  tracks: TopTrack[];
  title?: string;
  limit?: number;
}

export const TopTracks: React.FC<TopTracksProps> = ({
  tracks,
  title = 'Top Tracks',
  limit = 5,
}) => {
  if (tracks.length === 0) {
    return null;
  }

  const displayTracks = tracks.slice(0, limit);

  const handleTrackPress = (track: TopTrack) => {
    if (track.spotifyUrl) {
      Linking.openURL(track.spotifyUrl);
    }
  };

  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}

      {displayTracks.map((track, index) => (
        <TouchableOpacity
          key={track.id}
          style={styles.trackRow}
          onPress={() => handleTrackPress(track)}
          activeOpacity={0.7}
        >
          <Text style={styles.rank}>{index + 1}</Text>

          {track.imageUrl ? (
            <Image source={{ uri: track.imageUrl }} style={styles.trackImage} />
          ) : (
            <View style={[styles.trackImage, styles.placeholderImage]}>
              <Text>🎵</Text>
            </View>
          )}

          <View style={styles.trackInfo}>
            <Text style={styles.trackName} numberOfLines={1}>
              {track.name}
            </Text>
            <Text style={styles.artistName} numberOfLines={1}>
              {track.artistName}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  title: {
    ...typography.titleSmall,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.borderLight,
  },
  rank: {
    width: 24,
    ...typography.bodySmall,
    fontWeight: 'bold',
    color: colors.accentYellow,
    textAlign: 'center',
  },
  trackImage: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    marginHorizontal: spacing.sm,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  placeholderImage: {
    backgroundColor: colors.windowBgAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackInfo: {
    flex: 1,
  },
  trackName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  artistName: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: 2,
  },
});

