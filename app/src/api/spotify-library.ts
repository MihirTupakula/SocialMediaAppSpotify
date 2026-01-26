/**
 * Spotify Library API Client
 * 
 * For "Save to Spotify" and playlist features.
 * Requires Spotify authentication.
 */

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

export const spotifyLibraryApi = {
  /**
   * Save a track to user's Spotify library
   * Requires Spotify authentication
   */
  saveTrack: async (spotifyTrackId: string): Promise<SaveTrackResponse> => {
    const body: SaveTrackBody = { spotifyTrackId };
    const response = await apiClient.instance.post('/api/spotify/save-track', body);
    return response.data;
  },

  /**
   * Add track(s) to a Spotify playlist
   * Requires Spotify authentication
   */
  addToPlaylist: async (spotifyPlaylistId: string, spotifyTrackIds: string[]): Promise<AddToPlaylistResponse> => {
    const body: AddToPlaylistBody = { spotifyPlaylistId, spotifyTrackIds };
    const response = await apiClient.instance.post('/api/spotify/add-to-playlist', body);
    return response.data;
  },

  /**
   * Create a new Spotify playlist with tracks
   * Requires Spotify authentication
   */
  createPlaylist: async (name: string, spotifyTrackIds: string[], description?: string): Promise<CreatePlaylistResponse> => {
    const body: CreatePlaylistBody = { name, spotifyTrackIds, description };
    const response = await apiClient.instance.post('/api/spotify/create-playlist', body);
    return response.data;
  },

  /**
   * Get user's Spotify playlists
   * Requires Spotify authentication
   */
  getMyPlaylists: async (): Promise<GetMyPlaylistsResponse> => {
    const response = await apiClient.instance.get('/api/spotify/me/playlists');
    return response.data;
  },
};

