import React, { useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';

import { useAuth } from '../../hooks/useAuth';
import { useProfile } from '../../contexts/ProfileContext';
import { Avatar } from '../../components/profile/Avatar';
import { TopArtists } from '../../components/profile/TopArtists';
import { TopTracks } from '../../components/profile/TopTracks';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';
import { Window } from '../../components/windows/Window';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { FriendSearchModal } from '../../components/modals/FriendSearchModal';
import { FriendsListModal } from '../../components/modals/FriendsListModal';

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const {
    profile,
    isLoading,
    refreshProfile,
    syncSpotifyAvatar,
    uploadAvatar,
    refreshStats,
  } = useProfile();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAvatarLoading, setIsAvatarLoading] = useState(false);
  const [showFriendSearch, setShowFriendSearch] = useState(false);
  const [showFriendsList, setShowFriendsList] = useState(false);

  // Refresh handler
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Avatar options
  const handleAvatarPress = () => {
    Alert.alert('Profile Picture', 'Choose an option', [
      {
        text: 'Sync from Spotify',
        onPress: handleSyncSpotify,
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };

  const handleSyncSpotify = async () => {
    setIsAvatarLoading(true);
    try {
      await syncSpotifyAvatar();
      Alert.alert('Success', 'Profile picture synced from Spotify!');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setIsAvatarLoading(false);
    }
  };

  const handleRefreshStats = async () => {
    try {
      await refreshStats();
      Alert.alert('Success', 'Music stats refreshed!');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleFindFriends = () => {
    setShowFriendSearch(true);
  };

  if (isLoading && !profile) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.accentYellow} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.errorContainer, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>Failed to load profile</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refreshProfile}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <Window title="Profile.exe" icon="👤" style={[styles.window, { marginTop: insets.top }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.accentYellow} />
          }
        >
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.avatarContainer}>
              {isAvatarLoading ? (
                <View style={styles.avatarLoading}>
                  <ActivityIndicator size="large" color={colors.accentYellow} />
                </View>
              ) : (
                <Avatar
                  url={profile.avatarUrl}
                  name={profile.displayName || profile.username}
                  size={120}
                  onPress={handleAvatarPress}
                  showBorder
                />
              )}
            </View>

            <Text style={styles.displayName}>{profile.displayName || profile.username}</Text>
            <Text style={styles.username}>@{profile.username}</Text>

            {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{profile.stats?.totalPosts || 0}</Text>
                <Text style={styles.statLabel}>Posts</Text>
              </View>
              <View style={styles.statDivider} />
              <TouchableOpacity
                style={styles.statItem}
                onPress={() => setShowFriendsList(true)}
              >
                <Text style={styles.statValue}>{profile.stats?.friendsCount || 0}</Text>
                <Text style={styles.statLabel}>Friends</Text>
              </TouchableOpacity>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <Y2KButton
                title="Find Friends"
                onPress={handleFindFriends}
                variant="primary"
                size="medium"
              />
            </View>
          </View>

          {/* Top Artists */}
          {profile.stats?.topArtists && profile.stats.topArtists.length > 0 && (
            <View>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Top Artists</Text>
                <TouchableOpacity onPress={handleRefreshStats}>
                  <Text style={styles.refreshText}>🔄 Refresh</Text>
                </TouchableOpacity>
              </View>
              <TopArtists artists={profile.stats.topArtists} title="" />
            </View>
          )}

          {/* Top Tracks */}
          {profile.stats?.topTracks && profile.stats.topTracks.length > 0 && (
            <TopTracks tracks={profile.stats.topTracks} />
          )}

          {/* No Stats Message */}
          {(!profile.stats?.topArtists || profile.stats.topArtists.length === 0) && (
            <View style={styles.noStatsContainer}>
              <Text style={styles.noStatsText}>
                Connect your Spotify account to see your top artists and tracks!
              </Text>
            </View>
          )}

          {/* Logout */}
          <View style={styles.bottomSection}>
            <Y2KButton
              title="Logout"
              onPress={logout}
              variant="secondary"
              size="medium"
            />
          </View>
        </ScrollView>
      </Window>

      {/* Friend Search Modal */}
      <FriendSearchModal
        visible={showFriendSearch}
        onClose={() => setShowFriendSearch(false)}
      />

      {/* Friends List Modal */}
      <FriendsListModal
        visible={showFriendsList}
        onClose={() => setShowFriendsList(false)}
        userId={profile.id}
      />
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
    backgroundColor: colors.backgroundGradient.start,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.backgroundGradient.start,
  },
  errorText: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  retryButton: {
    backgroundColor: colors.accentYellow,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  retryText: {
    ...typography.button,
    color: colors.textPrimary,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarLoading: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.windowBgAlt,
    justifyContent: 'center',
    alignItems: 'center',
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.titleSmall,
    color: colors.textPrimary,
  },
  refreshText: {
    ...typography.bodySmall,
    color: colors.accentYellow,
  },
  noStatsContainer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  noStatsText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
  },
  bottomSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
});
