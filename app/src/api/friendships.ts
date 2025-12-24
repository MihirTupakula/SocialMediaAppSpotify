import { apiClient } from './client';

export interface FriendshipUser {
  id: string;
  username: string;
  avatar_url: string | null;
}

export interface Friendship {
  id: number;
  friend: FriendshipUser;
  created_at: string;
}

export interface FriendshipsListResponse {
  friends: Friendship[];
  pendingSent: Friendship[];
  pendingReceived: Friendship[];
}

export const friendshipsApi = {
  sendRequest: async (friendId: string): Promise<{ success: boolean }> => {
    const response = await apiClient.instance.post('/api/friendships/request', { friendId });
    return response.data;
  },

  acceptRequest: async (friendId: string): Promise<{ success: boolean }> => {
    const response = await apiClient.instance.post('/api/friendships/accept', { friendId });
    return response.data;
  },

  declineRequest: async (friendId: string): Promise<{ success: boolean }> => {
    const response = await apiClient.instance.post('/api/friendships/decline', { friendId });
    return response.data;
  },

  list: async (): Promise<FriendshipsListResponse> => {
    const response = await apiClient.instance.get('/api/friendships/list');
    return response.data;
  },
};
