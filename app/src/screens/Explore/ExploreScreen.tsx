import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Window } from '../../components/windows/Window';
import { StoriesBar } from '../../components/explore/StoriesBar';
import { ExploreCardView } from '../../components/explore/ExploreCardView';
import { FriendListeningModal } from '../../components/modals/FriendListeningModal';
import { useExploreStories } from '../../hooks/useExploreStories';
import { useExploreFeed } from '../../hooks/useExploreFeed';
import { FriendStory, ExploreCard } from '@shared/types/api';
import { colors, spacing } from '../../theme';

export function ExploreScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStory, setSelectedStory] = useState<FriendStory | null>(null);
  
  const { data: storiesData, isLoading: storiesLoading, refetch: refetchStories } = useExploreStories();
  const { data: feedData, isLoading: feedLoading, refetch: refetchFeed } = useExploreFeed();

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchStories(), refetchFeed()]);
    setRefreshing(false);
  };

  const stories = storiesData?.stories || [];
  const cards = feedData?.cards || [];

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <Window title="Explore.exe" icon="🔍" style={styles.window}>
        {/* Stories Bar */}
        {storiesLoading ? (
          <View style={styles.loadingContainer}>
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

        {/* Feed */}
        <ScrollView
          style={styles.feed}
          contentContainerStyle={styles.feedContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accentYellow}
            />
          }
        >
          {feedLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.accentYellow} />
            </View>
          ) : (
            cards.map((card) => (
              <ExploreCardView key={card.id} card={card} />
            ))
          )}
        </ScrollView>
      </Window>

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
    padding: spacing.xl,
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
});
