/**
 * Spotify API Client
 * 
 * For Spotify library and playlist features only.
 * Song search has been migrated to iTunes (see musicApi).
 * 
 * Requires Spotify authentication for all methods.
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

// Note: SpotifySearchTrack type kept for backward compatibility only
// Use MusicTrack from ./music.ts for search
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

export const spotifyApi = {
  /**
   * Save a track to user's Spotify library
   * Requires the track to have a spotifyTrackId
   */
  saveTrack: async (body: SaveTrackBody): Promise<SaveTrackResponse> => {
    const response = await apiClient.instance.post('/api/spotify/save-track', body);
    return response.data;
  },

  /**
   * Add track(s) to a Spotify playlist
   */
  addToPlaylist: async (body: AddToPlaylistBody): Promise<AddToPlaylistResponse> => {
    const response = await apiClient.instance.post('/api/spotify/add-to-playlist', body);
    return response.data;
  },

  /**
   * Create a new Spotify playlist with tracks
   */
  createPlaylist: async (body: CreatePlaylistBody): Promise<CreatePlaylistResponse> => {
    const response = await apiClient.instance.post('/api/spotify/create-playlist', body);
    return response.data;
  },

  /**
   * Get user's Spotify playlists
   */
  getMyPlaylists: async (): Promise<GetMyPlaylistsResponse> => {
    const response = await apiClient.instance.get('/api/spotify/me/playlists');
    return response.data;
  },
};
