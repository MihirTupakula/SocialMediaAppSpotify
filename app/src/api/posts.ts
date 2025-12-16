import { apiClient } from './client';
import {
  CreateSOTDBody,
  CreateSOTDResponse,
  CreateSeasonBody,
  CreateSeasonResponse,
} from '@shared/types/api';

export const postsApi = {
  createSOTD: async (body: CreateSOTDBody): Promise<CreateSOTDResponse> => {
    const response = await apiClient.instance.post('/api/posts/sotd', body);
    return response.data;
  },

  createSeason: async (body: CreateSeasonBody): Promise<CreateSeasonResponse> => {
    const response = await apiClient.instance.post('/api/posts/season', body);
    return response.data;
  },
};

