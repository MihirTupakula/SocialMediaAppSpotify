/**
 * Music Search API Client
 * 
 * Uses iTunes Search API via backend.
 * NO authentication required for search.
 */

import { apiClient } from './client';

/**
 * Music track from iTunes search
 */
export interface MusicTrack {
  id: string;
  source: 'itunes';
  name: string;
  artists: { name: string }[];
  album: {
    name: string;
    images: { url: string; height: number; width: number }[];
  };
  duration_ms: number;
  preview_url: string;
  genre?: string;
  release_date?: string;
  explicit: boolean;
  external_url?: string;
}

export interface MusicSearchResponse {
  tracks: MusicTrack[];
}

export const musicApi = {
  /**
   * Search for tracks using iTunes Search API
   * No authentication required.
   * 
   * @param query - Search query
   * @param limit - Max results (default 20)
   * @param country - ISO country code (default 'US')
   */
  searchTracks: async (
    query: string,
    limit: number = 20,
    country: string = 'US'
  ): Promise<MusicSearchResponse> => {
    const response = await apiClient.instance.get('/api/music/search', {
      params: { q: query, limit, country },
    });
    return response.data;
  },
};

