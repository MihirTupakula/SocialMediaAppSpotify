import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { TopArtist } from '../../api/profile';
import { colors, spacing, typography, borderRadius } from '../../theme';

interface TopArtistsProps {
  artists: TopArtist[];
  title?: string;
}

export const TopArtists: React.FC<TopArtistsProps> = ({
  artists,
  title = 'Top Artists',
}) => {
  if (artists.length === 0) {
    return null;
  }

  const handleArtistPress = (artist: TopArtist) => {
    if (artist.spotifyUrl) {
      Linking.openURL(artist.spotifyUrl);
    }
  };

  const renderArtist = ({ item, index }: { item: TopArtist; index: number }) => (
    <TouchableOpacity
      style={styles.artistCard}
      onPress={() => handleArtistPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.rankBadge}>
        <Text style={styles.rankText}>{index + 1}</Text>
      </View>
      
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.artistImage} />
      ) : (
        <View style={[styles.artistImage, styles.placeholderImage]}>
          <Text style={styles.placeholderText}>🎤</Text>
        </View>
      )}
      
      <Text style={styles.artistName} numberOfLines={2}>
        {item.name}
      </Text>
      
      {item.genres.length > 0 && (
        <Text style={styles.genres} numberOfLines={1}>
          {item.genres[0]}
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}
      
      <FlatList
        data={artists}
        renderItem={renderArtist}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  title: {
    ...typography.titleSmall,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.sm,
  },
  artistCard: {
    width: 100,
    marginHorizontal: spacing.xs,
    alignItems: 'center',
  },
  rankBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: colors.accentYellow,
    width: 24,
    height: 24,
    borderRadius: borderRadius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rankText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  artistImage: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.pill,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeholderImage: {
    backgroundColor: colors.windowBgAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 32,
  },
  artistName: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  genres: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
});

