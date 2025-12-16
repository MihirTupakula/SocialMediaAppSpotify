import { apiClient } from './client';
import { GetTrackSnippetResponse } from '@shared/types/api';

export const trackApi = {
  getSnippet: async (trackId: string): Promise<GetTrackSnippetResponse> => {
    const response = await apiClient.instance.get(`/api/track/snippet/${trackId}`);
    return response.data;
  },
};

