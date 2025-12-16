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

export const spotifyApi = {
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

