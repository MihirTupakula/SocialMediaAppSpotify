import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Window } from '../windows/Window';
import { profileApi, FriendListItem } from '../../api/profile';
import { Avatar } from '../profile/Avatar';
import { UserProfileModal } from './UserProfileModal';
import { colors, spacing, typography, borderRadius } from '../../theme';

interface FriendsListModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

export function FriendsListModal({ visible, onClose, userId }: FriendsListModalProps) {
  const [friends, setFriends] = useState<FriendListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const loadFriends = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);
      const friendsList = await profileApi.getUserFriends(userId);
      setFriends(friendsList);
    } catch (err: any) {
      console.error('Failed to load friends:', err);
      setError(err.message || 'Failed to load friends');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    if (visible) {
      loadFriends();
    }
  }, [visible, loadFriends]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadFriends();
  };

  const handleFriendPress = (friend: FriendListItem) => {
    setSelectedUserId(friend.id);
  };

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const renderFriend = ({ item }: { item: FriendListItem }) => (
    <TouchableOpacity
      style={styles.friendCard}
      onPress={() => handleFriendPress(item)}
      activeOpacity={0.7}
    >
      <Avatar
        url={item.avatarUrl}
        name={item.displayName || item.username}
        size={80}
        showBorder
      />
      <Text style={styles.friendName} numberOfLines={1}>
        {item.displayName || item.username}
      </Text>
      <Text style={styles.friendUsername} numberOfLines={1}>
        @{item.username}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Window title="Friends.exe" icon="👥" style={styles.window} onClose={handleClose}>
            <View style={styles.content}>
              {isLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={colors.accentYellow} />
                </View>
              ) : error ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                  <TouchableOpacity style={styles.retryButton} onPress={loadFriends}>
                    <Text style={styles.retryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <FlatList
                  data={friends}
                  renderItem={renderFriend}
                  keyExtractor={(item) => item.id}
                  numColumns={2}
                  contentContainerStyle={styles.listContent}
                  refreshControl={
                    <RefreshControl
                      refreshing={isRefreshing}
                      onRefresh={handleRefresh}
                      tintColor={colors.accentYellow}
                    />
                  }
                  ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                      <Text style={styles.emptyText}>No friends yet</Text>
                      <Text style={styles.emptySubtext}>Start connecting with people!</Text>
                    </View>
                  }
                  ListHeaderComponent={
                    friends.length > 0 ? (
                      <View style={styles.header}>
                        <Text style={styles.headerText}>
                          {friends.length} {friends.length === 1 ? 'Friend' : 'Friends'}
                        </Text>
                      </View>
                    ) : null
                  }
                />
              )}
            </View>
          </Window>
        </View>
      </View>

      {/* User Profile Modal */}
      <UserProfileModal
        visible={selectedUserId !== null}
        onClose={() => setSelectedUserId(null)}
        userId={selectedUserId || undefined}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    height: '75%',
  },
  window: {
    height: '100%',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  errorText: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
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
  listContent: {
    padding: spacing.md,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  headerText: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  friendCard: {
    flex: 1,
    margin: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.windowBgAlt,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    maxWidth: '48%',
  },
  friendName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  friendUsername: {
    ...typography.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    ...typography.titleMedium,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
  },
});

