import { apiClient } from './client';
import {
  SaveTrackBody,
  SaveTrackResponse,
  AddToPlaylistBody,
  AddToPlaylistResponse,
  CreatePlaylistBody,
  CreatePlaylistResponse,
  GetMyPlaylistsResponse,
} from '@shared/types/api';

export interface SpotifySearchTrack {
  id: string;
  name: string;
  artists: Array<{ name: string }>;
  album: {
    name: string;
    images: Array<{ url: string }>;
  };
  duration_ms: number;
  preview_url: string | null;
}

export interface SearchTracksResponse {
  tracks: SpotifySearchTrack[];
}

export const spotifyApi = {
  searchTracks: async (query: string, limit = 20): Promise<SearchTracksResponse> => {
    const response = await apiClient.instance.get('/api/spotify/search', {
      params: { q: query, limit },
    });
    return response.data;
  },

  saveTrack: async (body: SaveTrackBody): Promise<SaveTrackResponse> => {
    const response = await apiClient.instance.post('/api/spotify/save-track', body);
    return response.data;
  },

  addToPlaylist: async (body: AddToPlaylistBody): Promise<AddToPlaylistResponse> => {
    const response = await apiClient.instance.post('/api/spotify/add-to-playlist', body);
    return response.data;
  },

  createPlaylist: async (body: CreatePlaylistBody): Promise<CreatePlaylistResponse> => {
    const response = await apiClient.instance.post('/api/spotify/create-playlist', body);
    return response.data;
  },

  getMyPlaylists: async (): Promise<GetMyPlaylistsResponse> => {
    const response = await apiClient.instance.get('/api/spotify/me/playlists');
    return response.data;
  },
};

