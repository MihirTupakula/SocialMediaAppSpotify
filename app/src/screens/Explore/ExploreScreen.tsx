import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  StyleSheet, 
  ScrollView, 
  RefreshControl, 
  ActivityIndicator, 
  TouchableOpacity, 
  Text,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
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
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStory, setSelectedStory] = useState<FriendStory | null>(null);
  const [showCreateSOTD, setShowCreateSOTD] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [hasFetchedAfterPost, setHasFetchedAfterPost] = useState(false);

  const { data: storiesData, isLoading: storiesLoading, refetch: refetchStories } = useExploreStories();
  const { data: feedData, isLoading: feedLoading, isFetching: feedFetching, refetch: refetchFeed } = useExploreFeed('global'); // Always use 'global'

  // Scroll tracking for FAB animation
  const scrollY = useSharedValue(0);
  const lastScrollY = useRef(0);
  const fabTranslateY = useSharedValue(0);
  
  // Constants
  const FAB_HEIGHT = 60;
  const SCROLL_THRESHOLD = 5; // Minimum scroll delta to trigger animation
  const FAB_HIDE_DISTANCE = FAB_HEIGHT + 20; // Distance to hide FAB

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

  // Handle scroll events
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentScrollY = event.nativeEvent.contentOffset.y;
    const scrollDelta = currentScrollY - lastScrollY.current;
    
    // Update scroll position
    scrollY.value = currentScrollY;
    
    // Determine scroll direction and animate FAB
    if (Math.abs(scrollDelta) > SCROLL_THRESHOLD) {
      if (scrollDelta > 0 && currentScrollY > 50) {
        // Scrolling down - hide FAB
        fabTranslateY.value = withTiming(FAB_HIDE_DISTANCE, {
          duration: 250,
          easing: Easing.out(Easing.ease),
        });
      } else if (scrollDelta < 0) {
        // Scrolling up - show FAB
        fabTranslateY.value = withTiming(0, {
          duration: 250,
          easing: Easing.out(Easing.ease),
        });
      }
    }
    
    lastScrollY.current = currentScrollY;
  };

  // Animated style for FAB
  const fabAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: fabTranslateY.value,
        },
      ],
      opacity: interpolate(
        fabTranslateY.value,
        [0, FAB_HIDE_DISTANCE],
        [1, 0],
        Extrapolate.CLAMP
      ),
    };
  });

  const stories = storiesData?.stories || [];
  const cards = feedData?.cards || [];

  // Calculate FAB position - middle between old (10) and new (insets.bottom + tabBarHeight + 8)
  const tabBarHeight = 70; // Match MainNavigator tabBarStyle.height
  const fabBottomOffset = insets.bottom + tabBarHeight + 8; // Position above navigation bar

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
      style={[
        styles.container,
        {
          paddingTop: insets.top, // Safe area for notch/status bar
        }
      ]}
    >
      <Window title="Explore.exe" icon="🔍" style={styles.window}>
        {/* Posting Indicator */}
        {isPosting && (
          <View style={styles.postingBanner}>
            <ActivityIndicator size="small" color={colors.textPrimary} />
            <Text style={styles.postingText}>Posting...</Text>
          </View>
        )}

        {/* Feed */}
        <ScrollView
          style={styles.feed}
          contentContainerStyle={[
            styles.feedContent,
            { paddingBottom: insets.bottom + 90 }, // Account for taller navigation bar + safe area
          ]}
          onScroll={handleScroll}
          scrollEventThrottle={16} // 60fps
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

      {/* Floating Action Button - animated based on scroll */}
      <Animated.View
        style={[
          styles.fab,
          { bottom: fabBottomOffset },
          fabAnimatedStyle,
        ]}
      >
        <TouchableOpacity
          onPress={() => setShowCreateSOTD(true)}
          activeOpacity={0.8}
          style={styles.fabTouchable}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      </Animated.View>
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
    marginTop: 0, // No top margin, safe area padding handles it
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
    left: '50%',
    marginLeft: -30, // Half of width to center
    width: 60,
    height: 60,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.accentYellow,
    borderWidth: borderWidth.thick,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 1000, // Ensure FAB is above other content
  },
  fabTouchable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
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
});
