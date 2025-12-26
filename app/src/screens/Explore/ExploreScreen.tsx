import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, Text, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Window } from '../../components/windows/Window';
import { StoriesBar } from '../../components/explore/StoriesBar';
import { ExploreCardView } from '../../components/explore/ExploreCardView';
import { FriendListeningModal } from '../../components/modals/FriendListeningModal';
import { CreateSOTDModal } from '../../components/modals/CreateSOTDModal';
import { useExploreStories } from '../../hooks/useExploreStories';
import { useExploreFeed } from '../../hooks/useExploreFeed';
import { FriendStory, ExploreCard } from '@shared/types/api';
import { colors, spacing, borderRadius, borderWidth, typography } from '../../theme';

export function ExploreScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStory, setSelectedStory] = useState<FriendStory | null>(null);
  const [showCreateSOTD, setShowCreateSOTD] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [hasFetchedAfterPost, setHasFetchedAfterPost] = useState(false);
  const [feedFilter, setFeedFilter] = useState<'global' | 'friends'>('global');

  const { data: storiesData, isLoading: storiesLoading, refetch: refetchStories } = useExploreStories();
  const { data: feedData, isLoading: feedLoading, isFetching: feedFetching, refetch: refetchFeed } = useExploreFeed(feedFilter);

  // Track when feed starts fetching after posting
  useEffect(() => {
    if (isPosting && feedFetching) {
      setHasFetchedAfterPost(true);
    }
  }, [isPosting, feedFetching]);

  // Hide posting banner when feed finishes fetching (only after it actually fetched)
  useEffect(() => {
    if (isPosting && hasFetchedAfterPost && !feedFetching && !feedLoading) {
      // Feed has finished refetching, hide the banner
      const timer = setTimeout(() => {
        setIsPosting(false);
        setHasFetchedAfterPost(false);
      }, 500); // Keep banner visible for 500ms after fetch completes for better UX
      return () => clearTimeout(timer);
    }
  }, [isPosting, hasFetchedAfterPost, feedFetching, feedLoading]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchStories(), refetchFeed()]);
    setRefreshing(false);
  };

  const handleSOTDCreated = async () => {
    await refetchFeed();
  };

  const stories = storiesData?.stories || [];
  const cards = feedData?.cards || [];

  // Debug logging
  console.log('🔍 ExploreScreen render:', {
    feedLoading,
    feedDataExists: !!feedData,
    cardsCount: cards.length,
    cardTypes: cards.map(c => c.type),
  });

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <Window title="Explore.exe" icon="🔍" style={styles.window}>
        {/* Posting Indicator */}
        {isPosting && (
          <View style={styles.postingBanner}>
            <ActivityIndicator size="small" color={colors.textPrimary} />
            <Text style={styles.postingText}>Posting...</Text>
          </View>
        )}

        {/* Feed Filter Toggle */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              feedFilter === 'global' && styles.filterButtonActive,
            ]}
            onPress={() => setFeedFilter('global')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterButtonText,
              feedFilter === 'global' && styles.filterButtonTextActive,
            ]}>
              🌍 Everyone
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              feedFilter === 'friends' && styles.filterButtonActive,
            ]}
            onPress={() => setFeedFilter('friends')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterButtonText,
              feedFilter === 'friends' && styles.filterButtonTextActive,
            ]}>
              👥 Friends
            </Text>
          </TouchableOpacity>
        </View>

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
      {/* Friend Listening Modal */}
      {selectedStory && (
        <FriendListeningModal
          story={selectedStory}
          visible={!!selectedStory}
          onClose={() => setSelectedStory(null)}
        />
      )}

      {/* Create SOTD Modal */}
      <CreateSOTDModal
        visible={showCreateSOTD}
        onClose={() => setShowCreateSOTD(false)}
        onSuccess={handleSOTDCreated}
        onPostingStart={() => setIsPosting(true)}
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowCreateSOTD(true)}
        activeOpacity={0.8}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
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
    gap: spacing.md,
  },
  fab: {
    position: 'absolute',
    bottom: 10,
    left: '50%',
    marginLeft: -30, // Half of width to center
    width: 60,
    height: 60,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.accentPink,
    borderWidth: borderWidth.thick,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  fabIcon: {
    ...typography.titleLarge,
    fontSize: 32,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  postingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.accentYellow,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  postingText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  filterButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    backgroundColor: colors.windowBgAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: colors.accentYellow,
    borderColor: colors.border,
  },
  filterButtonText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterButtonTextActive: {
    color: colors.textPrimary,
  },
});
