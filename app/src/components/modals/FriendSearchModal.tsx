import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Window } from '../windows/Window';
import { Y2KButton } from '../buttons/Y2KButton';
import { usersApi, UserSearchResult } from '../../api/users';
import { friendshipsApi, Friendship } from '../../api/friendships';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';

interface FriendSearchModalProps {
  visible: boolean;
  onClose: () => void;
}

export function FriendSearchModal({ visible, onClose }: FriendSearchModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [friendsList, setFriendsList] = useState<{
    friends: Friendship[];
    pendingSent: Friendship[];
    pendingReceived: Friendship[];
  } | null>(null);
  const [loadingFriendships, setLoadingFriendships] = useState(true);
  const [sendingRequests, setSendingRequests] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (visible) {
      loadFriendships();
    }
  }, [visible]);

  const loadFriendships = async () => {
    try {
      setLoadingFriendships(true);
      const data = await friendshipsApi.list();
      setFriendsList(data);
    } catch (error) {
      console.error('Error loading friendships:', error);
    } finally {
      setLoadingFriendships(false);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      setIsSearching(true);
      const response = await usersApi.search(query, 20);
      setSearchResults(response.users);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendFriendRequest = async (userId: string, username: string) => {
    try {
      setSendingRequests((prev) => new Set(prev).add(userId));
      await friendshipsApi.sendRequest(userId);
      Alert.alert('Success!', `Friend request sent to ${username}`);
      await loadFriendships();
    } catch (error: any) {
      console.error('Error sending friend request:', error);
      Alert.alert('Error', error.message || 'Failed to send friend request');
    } finally {
      setSendingRequests((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleAcceptRequest = async (friendId: string, username: string) => {
    try {
      await friendshipsApi.acceptRequest(friendId);
      Alert.alert('Success!', `You are now friends with ${username}`);
      await loadFriendships();
    } catch (error: any) {
      console.error('Error accepting friend request:', error);
      Alert.alert('Error', error.message || 'Failed to accept friend request');
    }
  };

  const handleDeclineRequest = async (friendId: string) => {
    try {
      await friendshipsApi.declineRequest(friendId);
      await loadFriendships();
    } catch (error: any) {
      console.error('Error declining friend request:', error);
      Alert.alert('Error', error.message || 'Failed to decline friend request');
    }
  };

  const getFriendshipStatus = (userId: string): 'none' | 'friends' | 'pending_sent' | 'pending_received' => {
    if (!friendsList) return 'none';

    if (friendsList.friends.some((f) => f.friend.id === userId)) {
      return 'friends';
    }
    if (friendsList.pendingSent.some((f) => f.friend.id === userId)) {
      return 'pending_sent';
    }
    if (friendsList.pendingReceived.some((f) => f.friend.id === userId)) {
      return 'pending_received';
    }
    return 'none';
  };

  const handleClose = () => {
    setSearchQuery('');
    setSearchResults([]);
    onClose();
  };

  const renderUserItem = ({ item }: { item: UserSearchResult }) => {
    const status = getFriendshipStatus(item.id);
    const isSending = sendingRequests.has(item.id);

    let buttonText = 'Add Friend';
    let buttonDisabled = false;
    let buttonAction = () => handleSendFriendRequest(item.id, item.username);

    if (status === 'friends') {
      buttonText = '✓ Friends';
      buttonDisabled = true;
    } else if (status === 'pending_sent') {
      buttonText = 'Pending...';
      buttonDisabled = true;
    } else if (status === 'pending_received') {
      buttonText = 'Accept';
      buttonAction = () => handleAcceptRequest(item.id, item.username);
    }

    return (
      <View style={styles.userItem}>
        <View style={styles.userInfo}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {item.username?.[0]?.toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={styles.username}>{item.username || 'Unknown'}</Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {item.email}
            </Text>
          </View>
        </View>
        <Y2KButton
          title={isSending ? '...' : buttonText}
          onPress={buttonAction}
          variant={status === 'none' || status === 'pending_received' ? 'primary' : 'secondary'}
          size="small"
          disabled={buttonDisabled || isSending}
          style={styles.addButton}
        />
      </View>
    );
  };

  const renderPendingRequest = ({ item }: { item: Friendship }) => (
    <View style={styles.pendingItem}>
      <View style={styles.userInfo}>
        <View style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>
            {item.friend.username?.[0]?.toUpperCase() || '?'}
          </Text>
        </View>
        <Text style={styles.username}>{item.friend.username || 'Unknown'}</Text>
      </View>
      <View style={styles.pendingActions}>
        <Y2KButton
          title="Accept"
          onPress={() => handleAcceptRequest(item.friend.id, item.friend.username)}
          variant="primary"
          size="small"
          style={styles.pendingButton}
        />
        <Y2KButton
          title="Decline"
          onPress={() => handleDeclineRequest(item.friend.id)}
          variant="secondary"
          size="small"
          style={styles.pendingButton}
        />
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Window title="Find Friends.exe" icon="👥" style={styles.window}>
            <View style={styles.content}>
              {/* Search Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Search Users</Text>
                <View style={styles.searchContainer}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search by username..."
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={handleSearch}
                    autoCapitalize="none"
                  />
                  {isSearching && (
                    <ActivityIndicator
                      size="small"
                      color={colors.accentYellow}
                      style={styles.searchSpinner}
                    />
                  )}
                </View>

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <FlatList
                    data={searchResults}
                    keyExtractor={(item) => item.id}
                    renderItem={renderUserItem}
                    style={styles.resultsList}
                  />
                )}

                {searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
                  <Text style={styles.noResults}>No users found</Text>
                )}
              </View>

              {/* Pending Requests Section */}
              {!loadingFriendships && friendsList && friendsList.pendingReceived.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    Friend Requests ({friendsList.pendingReceived.length})
                  </Text>
                  <FlatList
                    data={friendsList.pendingReceived}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderPendingRequest}
                    style={styles.pendingList}
                  />
                </View>
              )}

              {/* Close Button */}
              <Y2KButton title="Close" onPress={handleClose} variant="secondary" />
            </View>
          </Window>
        </View>
      </View>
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
    gap: spacing.lg,
    flex: 1,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.titleSmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  searchContainer: {
    position: 'relative',
  },
  searchInput: {
    ...typography.bodyMedium,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
  },
  searchSpinner: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
  },
  resultsList: {
    maxHeight: 250,
  },
  pendingList: {
    maxHeight: 200,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  pendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    backgroundColor: colors.accentYellow,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.accentBlue,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    ...typography.bodyLarge,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  userDetails: {
    flex: 1,
  },
  username: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  userEmail: {
    ...typography.caption,
    color: colors.textMuted,
  },
  addButton: {
    minWidth: 100,
  },
  pendingActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pendingButton: {
    minWidth: 80,
  },
  noResults: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.xl,
  },
});
