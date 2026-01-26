import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

import { profileApi, UserProfile, FriendListItem } from '../../api/profile';
import { friendshipsApi } from '../../api/friendships';
import { Avatar } from '../../components/profile/Avatar';
import { TopArtists } from '../../components/profile/TopArtists';
import { TopTracks } from '../../components/profile/TopTracks';
import { FriendsList } from '../../components/profile/FriendsList';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';
import { Window } from '../../components/windows/Window';
import { Y2KButton } from '../../components/buttons/Y2KButton';

type RouteParams = {
  UserProfile: {
    userId?: string;
    username?: string;
  };
};

export function UserProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RouteParams, 'UserProfile'>>();
  const { userId, username } = route.params;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friends, setFriends] = useState<FriendListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFriendActionLoading, setIsFriendActionLoading] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      let fetchedProfile: UserProfile;

      if (userId) {
        fetchedProfile = await profileApi.getProfileById(userId);
      } else if (username) {
        fetchedProfile = await profileApi.getProfileByUsername(username);
      } else {
        throw new Error('No user identifier provided');
      }

      setProfile(fetchedProfile);

      // Load friends if we can view them
      if (
        fetchedProfile.relationship?.isSelf ||
        fetchedProfile.profileVisibility === 'public' ||
        (fetchedProfile.profileVisibility === 'friends' && fetchedProfile.relationship?.isFriend)
      ) {
        const friendsList = await profileApi.getUserFriends(fetchedProfile.id);
        setFriends(friendsList);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to load profile');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  }, [userId, username, navigation]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadProfile();
    setIsRefreshing(false);
  };

  const handleFriendAction = async () => {
    if (!profile) return;

    setIsFriendActionLoading(true);

    try {
      if (profile.relationship?.isPendingReceived) {
        // Accept friend request
        await friendshipsApi.acceptRequest(profile.id);
        Alert.alert('Success', `You are now friends with ${profile.displayName || profile.username}!`);
      } else if (profile.relationship?.isPendingSent) {
        // Cancel request
        await friendshipsApi.declineRequest(profile.id);
        Alert.alert('Success', 'Friend request cancelled.');
      } else if (profile.relationship?.isFriend) {
        // Unfriend confirmation
        Alert.alert(
          'Remove Friend',
          `Are you sure you want to remove ${profile.displayName || profile.username} as a friend?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Remove',
              style: 'destructive',
              onPress: async () => {
                await friendshipsApi.declineRequest(profile.id);
                loadProfile();
              },
            },
          ]
        );
        return;
      } else {
        // Send friend request
        await friendshipsApi.sendRequest(profile.id);
        Alert.alert('Success', 'Friend request sent!');
      }

      // Refresh profile to update relationship status
      loadProfile();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Action failed');
    } finally {
      setIsFriendActionLoading(false);
    }
  };

  const getFriendButtonText = (): string => {
    if (!profile?.relationship) return 'Add Friend';

    if (profile.relationship.isSelf) return '';
    if (profile.relationship.isFriend) return '✓ Friends';
    if (profile.relationship.isPendingSent) return 'Request Sent';
    if (profile.relationship.isPendingReceived) return 'Accept Request';

    return 'Add Friend';
  };

  const getFriendButtonVariant = (): 'primary' | 'secondary' => {
    if (!profile?.relationship) return 'primary';

    if (profile.relationship.isFriend) return 'secondary';
    if (profile.relationship.isPendingSent) return 'secondary';
    if (profile.relationship.isPendingReceived) return 'primary';

    return 'primary';
  };

  if (isLoading) {
    return (
      <LinearGradient
        colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
        style={styles.container}
      >
        <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
          <ActivityIndicator size="large" color={colors.accentYellow} />
        </View>
      </LinearGradient>
    );
  }

  if (!profile) {
    return (
      <LinearGradient
        colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
        style={styles.container}
      >
        <View style={[styles.errorContainer, { paddingTop: insets.top }]}>
          <Text style={styles.errorText}>Profile not found</Text>
        </View>
      </LinearGradient>
    );
  }

  const canViewStats =
    profile.showListeningStats &&
    (profile.relationship?.isSelf ||
      profile.profileVisibility === 'public' ||
      (profile.profileVisibility === 'friends' && profile.relationship?.isFriend));

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <Window title="Profile.exe" icon="👤" style={[styles.window, { marginTop: insets.top }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.accentYellow} />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <Avatar
              url={profile.avatarUrl}
              name={profile.displayName || profile.username}
              size={120}
              showBorder
            />

            <Text style={styles.displayName}>{profile.displayName || profile.username}</Text>
            <Text style={styles.username}>@{profile.username}</Text>

            {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{profile.stats?.totalPosts || 0}</Text>
                <Text style={styles.statLabel}>Posts</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{profile.stats?.friendsCount || 0}</Text>
                <Text style={styles.statLabel}>Friends</Text>
              </View>
            </View>

            {/* Friend Action Button */}
            {!profile.relationship?.isSelf && (
              <View style={styles.actionButtons}>
                <Y2KButton
                  title={isFriendActionLoading ? '...' : getFriendButtonText()}
                  onPress={handleFriendAction}
                  variant={getFriendButtonVariant()}
                  size="medium"
                  disabled={isFriendActionLoading}
                />
              </View>
            )}
          </View>

          {/* Private Profile Message */}
          {profile.profileVisibility === 'private' && !profile.relationship?.isSelf && (
            <View style={styles.privateMessage}>
              <Text style={styles.privateText}>🔒 This profile is private</Text>
            </View>
          )}

          {/* Friends Only Message */}
          {profile.profileVisibility === 'friends' &&
            !profile.relationship?.isFriend &&
            !profile.relationship?.isSelf && (
              <View style={styles.privateMessage}>
                <Text style={styles.privateText}>
                  👥 Only friends can view this profile's details
                </Text>
              </View>
            )}

          {/* Friends List */}
          {friends.length > 0 && <FriendsList friends={friends} />}

          {/* Top Artists */}
          {canViewStats && profile.stats?.topArtists && profile.stats.topArtists.length > 0 && (
            <TopArtists artists={profile.stats.topArtists} />
          )}

          {/* Top Tracks */}
          {canViewStats && profile.stats?.topTracks && profile.stats.topTracks.length > 0 && (
            <TopTracks tracks={profile.stats.topTracks} />
          )}
        </ScrollView>
      </Window>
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
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  displayName: {
    ...typography.titleMedium,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  username: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  bio: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  statLabel: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  statDivider: {
    width: borderWidth.thin,
    backgroundColor: colors.borderLight,
    marginHorizontal: spacing.lg,
  },
  actionButtons: {
    marginTop: spacing.lg,
    width: '100%',
    paddingHorizontal: spacing.lg,
  },
  privateMessage: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  privateText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
});

