import { apiClient } from './client';
import {
  AddReactionBody,
  AddReactionResponse,
  RemoveReactionBody,
  RemoveReactionResponse,
  GetReactionsResponse,
} from '@shared/types/api';

export const reactionsApi = {
  add: async (body: AddReactionBody): Promise<AddReactionResponse> => {
    const response = await apiClient.instance.post('/api/reactions/add', body);
    return response.data;
  },

  remove: async (body: RemoveReactionBody): Promise<RemoveReactionResponse> => {
    const response = await apiClient.instance.post('/api/reactions/remove', body);
    return response.data;
  },

  get: async (targetType: 'POST' | 'TRACK', targetId: number): Promise<GetReactionsResponse> => {
    const response = await apiClient.instance.get(`/api/reactions/${targetType}/${targetId}`);
    return response.data;
  },
};

