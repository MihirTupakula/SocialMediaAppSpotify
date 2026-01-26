import { apiClient } from './client';

// ============================================================================
// Types
// ============================================================================

export interface TopArtist {
  id: string;
  name: string;
  imageUrl: string | null;
  genres: string[];
  spotifyUrl: string | null;
}

export interface TopTrack {
  id: string;
  name: string;
  artistName: string;
  albumName: string;
  imageUrl: string | null;
  spotifyUrl: string | null;
}

export interface ProfileStats {
  totalPosts: number;
  friendsCount: number;
  topArtists: TopArtist[];
  topTracks: TopTrack[];
}

export interface ProfileRelationship {
  isSelf: boolean;
  isFriend: boolean;
  isPendingSent: boolean;
  isPendingReceived: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarSource: 'default' | 'spotify' | 'custom';
  bio: string | null;
  profileVisibility: 'public' | 'friends' | 'private';
  showListeningStats: boolean;
  createdAt: string;
  stats?: ProfileStats;
  relationship?: ProfileRelationship;
}

export interface FriendListItem {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  friendsSince: string;
}

export interface ProfileUpdateData {
  displayName?: string;
  bio?: string;
  profileVisibility?: 'public' | 'friends' | 'private';
  showListeningStats?: boolean;
}

// ============================================================================
// API Functions
// ============================================================================

export const profileApi = {
  /**
   * Get current user's profile
   */
  getMyProfile: async (): Promise<UserProfile> => {
    const response = await apiClient.instance.get('/api/profile/me');
    return response.data.profile;
  },

  /**
   * Get a user's profile by ID
   */
  getProfileById: async (userId: string): Promise<UserProfile> => {
    const response = await apiClient.instance.get(`/api/profile/user/${userId}`);
    return response.data.profile;
  },

  /**
   * Get a user's profile by username
   */
  getProfileByUsername: async (username: string): Promise<UserProfile> => {
    const response = await apiClient.instance.get(`/api/profile/username/${username}`);
    return response.data.profile;
  },

  /**
   * Update current user's profile
   */
  updateProfile: async (data: ProfileUpdateData): Promise<UserProfile> => {
    const response = await apiClient.instance.patch('/api/profile/me', data);
    return response.data.profile;
  },

  /**
   * Sync profile picture from Spotify
   */
  syncSpotifyAvatar: async (): Promise<string> => {
    const response = await apiClient.instance.post('/api/profile/me/avatar/sync-spotify');
    return response.data.avatarUrl;
  },

  /**
   * Upload custom avatar (base64)
   * Note: Requires expo-file-system for React Native
   * Install: npx expo install expo-file-system
   */
  uploadAvatar: async (imageUri: string): Promise<string> => {
    try {
      // Try to use expo-file-system if available
      const FileSystem = require('expo-file-system');
      const base64data = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      // Determine mime type from URI
      const extension = imageUri.split('.').pop()?.toLowerCase();
      const mimeTypeMap: Record<string, string> = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
      };
      const mimeType = mimeTypeMap[extension || ''] || 'image/jpeg';
      
      // Add data URL prefix
      const base64WithPrefix = `data:${mimeType};base64,${base64data}`;
      
      const apiResponse = await apiClient.instance.post('/api/profile/me/avatar/upload', {
        imageData: base64WithPrefix,
        mimeType,
      });
      
      return apiResponse.data.avatarUrl;
    } catch (error) {
      // Fallback: if expo-file-system is not available, throw helpful error
      throw new Error(
        'expo-file-system is required for avatar uploads. Install it with: npx expo install expo-file-system'
      );
    }
  },

  /**
   * Get a user's friends list
   */
  getUserFriends: async (userId: string): Promise<FriendListItem[]> => {
    const response = await apiClient.instance.get(`/api/profile/user/${userId}/friends`);
    return response.data.friends;
  },

  /**
   * Refresh music stats
   */
  refreshStats: async (): Promise<UserProfile> => {
    const response = await apiClient.instance.post('/api/profile/me/stats/refresh');
    return response.data.profile;
  },
};

