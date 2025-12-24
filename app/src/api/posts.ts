import { apiClient } from './client';

export interface CreateSOTDRequest {
  spotifyTrackId: string;
  caption?: string;
}

export interface CreateSOTDResponse {
  success: boolean;
  sotdPost?: {
    id: number;
    userId: string;
    trackId: number;
    caption: string | null;
    postDate: string;
    createdAt: string;
  };
  error?: string;
}

export interface GetTodaySOTDResponse {
  sotdPost: {
    id: number;
    userId: string;
    caption: string | null;
    postDate: string;
    createdAt: string;
    track: any;
  } | null;
}

export const postsApi = {
  /**
   * Create a Song of the Day post
   */
  createSOTD: async (data: CreateSOTDRequest): Promise<CreateSOTDResponse> => {
    const response = await apiClient.post('/posts/sotd', data);
    return response.data;
  },

  /**
   * Get today's SOTD for current user
   */
  getTodaySOTD: async (): Promise<GetTodaySOTDResponse> => {
    const response = await apiClient.get('/posts/sotd/today');
    return response.data;
  },

  /**
   * Delete an SOTD post
   */
  deleteSOTD: async (id: number): Promise<{ success: boolean }> => {
    const response = await apiClient.delete(`/posts/sotd/${id}`);
    return response.data;
  },
};
