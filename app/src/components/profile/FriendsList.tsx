import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { FriendListItem } from '../../api/profile';
import { Avatar } from './Avatar';
import { colors, spacing, typography, borderRadius } from '../../theme';

interface FriendsListProps {
  friends: FriendListItem[];
  title?: string;
  showAll?: boolean;
  limit?: number;
  onSeeAll?: () => void;
  onFriendPress?: (friend: FriendListItem) => void;
}

export const FriendsList: React.FC<FriendsListProps> = ({
  friends,
  title = 'Friends',
  showAll = false,
  limit = 6,
  onSeeAll,
  onFriendPress,
}) => {
  const navigation = useNavigation<any>();

  if (friends.length === 0) {
    return null;
  }

  const displayFriends = showAll ? friends : friends.slice(0, limit);
  const hasMore = friends.length > limit && !showAll;

  const handleFriendPress = (friend: FriendListItem) => {
    if (onFriendPress) {
      onFriendPress(friend);
    } else {
      navigation.navigate('UserProfile', { userId: friend.id });
    }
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
        size={60}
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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {title} ({friends.length})
        </Text>
        {hasMore && onSeeAll && (
          <TouchableOpacity onPress={onSeeAll}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={displayFriends}
        renderItem={renderFriend}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.titleSmall,
    color: colors.textPrimary,
  },
  seeAll: {
    ...typography.bodySmall,
    color: colors.accentYellow,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: spacing.sm,
  },
  friendCard: {
    width: 80,
    marginHorizontal: spacing.xs,
    alignItems: 'center',
  },
  friendName: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  friendUsername: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});

