import { apiClient } from './client';
import { GetExploreStoriesResponse, GetExploreFeedResponse } from '@shared/types/api';

export const exploreApi = {
  getStories: async (): Promise<GetExploreStoriesResponse> => {
    const response = await apiClient.instance.get('/api/explore/stories');
    return response.data;
  },

  getFeed: async (): Promise<GetExploreFeedResponse> => {
    const response = await apiClient.instance.get('/api/explore/feed');
    return response.data;
  },
};

