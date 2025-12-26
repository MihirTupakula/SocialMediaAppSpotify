import { apiClient } from './client';
import type {
  CreateCommentBody,
  CreateCommentResponse,
  GetCommentsResponse,
  DeleteCommentResponse,
} from '@shared/types/api';

export const commentsApi = {
  /**
   * Create a comment on a post
   */
  createComment: async (body: CreateCommentBody): Promise<CreateCommentResponse> => {
    const response = await apiClient.instance.post<CreateCommentResponse>('/api/comments', body);
    return response.data;
  },

  /**
   * Get all comments for a post
   */
  getComments: async (postId: number): Promise<GetCommentsResponse> => {
    const response = await apiClient.instance.get<GetCommentsResponse>(`/api/comments/${postId}`);
    return response.data;
  },

  /**
   * Delete a comment
   */
  deleteComment: async (commentId: number): Promise<DeleteCommentResponse> => {
    const response = await apiClient.instance.delete<DeleteCommentResponse>(`/api/comments/${commentId}`);
    return response.data;
  },
};
