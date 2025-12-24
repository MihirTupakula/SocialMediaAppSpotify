import { apiClient } from './client';

export interface UserSearchResult {
  id: string;
  username: string;
  avatar_url: string | null;
  email: string;
}

export interface SearchUsersResponse {
  users: UserSearchResult[];
}

export const usersApi = {
  search: async (query: string, limit = 20): Promise<SearchUsersResponse> => {
    const response = await apiClient.instance.get('/api/users/search', {
      params: { q: query, limit },
    });
    return response.data;
  },
};
