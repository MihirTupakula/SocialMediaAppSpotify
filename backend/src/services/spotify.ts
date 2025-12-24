import axios, { AxiosInstance } from 'axios';
import { supabaseAdmin } from './supabase';
import { env } from '../config';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_AUTH_BASE = 'https://accounts.spotify.com';

export interface SpotifyAccountRow {
  id: number;
  user_id: string;
  spotify_user_id: string;
  access_token: string;
  refresh_token: string;
  scope: string | null;
  expires_at: string;
}

export interface SpotifyTrack {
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

export interface SpotifyPlaybackState {
  is_playing: boolean;
  item: SpotifyTrack | null;
  timestamp: number;
}

export interface SpotifyRecentlyPlayedItem {
  track: SpotifyTrack;
  played_at: string;
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  description?: string;
  images: Array<{ url: string }>;
  tracks: {
    total: number;
  };
  owner: {
    id: string;
    display_name?: string;
  };
}

export interface SpotifyUser {
  id: string;
  display_name: string;
  email: string;
  images: Array<{ url: string }>;
}

/**
 * Get Spotify account for a user
 */
export async function getSpotifyAccountForUser(userId: string): Promise<SpotifyAccountRow | null> {
  const { data, error } = await supabaseAdmin
    .from('spotify_accounts')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;

  return data as SpotifyAccountRow;
}

/**
 * Ensure access token is valid, refresh if needed
 */
export async function ensureValidAccessToken(userId: string): Promise<string> {
  const account = await getSpotifyAccountForUser(userId);
  
  if (!account) {
    throw new Error('No Spotify account linked');
  }

  const expiresAt = new Date(account.expires_at).getTime();
  const now = Date.now();
  const buffer = 2 * 60 * 1000; // 2 minutes

  // If token expires within 2 minutes, refresh it
  if (expiresAt < now + buffer) {
    const { access_token, expires_in } = await refreshSpotifyToken(account.refresh_token);
    
    const newExpiresAt = new Date(now + expires_in * 1000).toISOString();

    await supabaseAdmin
      .from('spotify_accounts')
      .update({
        access_token,
        expires_at: newExpiresAt,
      })
      .eq('user_id', userId);

    return access_token;
  }

  return account.access_token;
}

/**
 * Refresh Spotify access token
 */
async function refreshSpotifyToken(refreshToken: string): Promise<{ access_token: string; expires_in: number }> {
    const response = await axios.post(
    `${SPOTIFY_AUTH_BASE}/api/token`,
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      {
        headers: {
          Authorization: `Basic ${Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return {
      access_token: response.data.access_token,
      expires_in: response.data.expires_in,
    };
  }

/**
 * Create an authenticated axios instance for Spotify API
 */
async function getSpotifyClient(userId: string): Promise<AxiosInstance> {
  const accessToken = await ensureValidAccessToken(userId);

  return axios.create({
    baseURL: SPOTIFY_API_BASE,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });
}

/**
 * Generic GET request to Spotify API
 */
export async function spotifyGet<T>(userId: string, path: string, params?: Record<string, any>): Promise<T> {
  const client = await getSpotifyClient(userId);
  const response = await client.get(path, { params });
  return response.data;
}

/**
 * Generic POST request to Spotify API
 */
export async function spotifyPost<T>(userId: string, path: string, body?: any): Promise<T> {
  const client = await getSpotifyClient(userId);
  const response = await client.post(path, body);
  return response.data;
}

/**
 * Generic PUT request to Spotify API
 */
export async function spotifyPut<T>(userId: string, path: string, body?: any): Promise<T> {
  const client = await getSpotifyClient(userId);
  const response = await client.put(path, body);
  return response.data;
}

/**
 * Get current playback state
 */
export async function getCurrentPlayback(userId: string): Promise<SpotifyPlaybackState | null> {
  try {
    return await spotifyGet<SpotifyPlaybackState>(userId, '/me/player/currently-playing');
  } catch (error: any) {
    if (error.response?.status === 204) {
      // No content = not playing
      return null;
    }
    throw error;
  }
}

/**
 * Get recently played tracks
 */
export async function getRecentlyPlayed(userId: string, limit = 20): Promise<SpotifyRecentlyPlayedItem[]> {
  const response = await spotifyGet<{ items: SpotifyRecentlyPlayedItem[] }>(
    userId,
    '/me/player/recently-played',
    { limit }
  );
  return response.items || [];
}

/**
 * Get top tracks
 */
export async function getTopTracks(
  userId: string,
  limit = 20,
  timeRange: 'short_term' | 'medium_term' | 'long_term' = 'medium_term'
): Promise<SpotifyTrack[]> {
  const response = await spotifyGet<{ items: SpotifyTrack[] }>(
    userId,
    '/me/top/tracks',
    { limit, time_range: timeRange }
  );
  return response.items || [];
}

/**
 * Search for tracks
 */
export async function searchTracks(userId: string, query: string, limit = 20): Promise<SpotifyTrack[]> {
  const response = await spotifyGet<{ tracks: { items: SpotifyTrack[] } }>(
    userId,
    '/search',
    { q: query, type: 'track', limit }
  );
  return response.tracks.items;
}

/**
 * Get track metadata (public endpoint, no user needed, but we'll use authenticated for consistency)
 */
export async function getTrackMetadata(userId: string, spotifyTrackId: string): Promise<SpotifyTrack> {
  return await spotifyGet<SpotifyTrack>(userId, `/tracks/${spotifyTrackId}`);
}

/**
 * Get user's playlists
 */
export async function getUserPlaylists(userId: string, limit = 50, offset = 0): Promise<{ items: SpotifyPlaylist[] }> {
  return await spotifyGet<{ items: SpotifyPlaylist[] }>(
    userId,
    '/me/playlists',
    { limit, offset }
  );
}

/**
 * Save track to user's library
 */
export async function saveTrack(userId: string, spotifyTrackId: string): Promise<void> {
  await spotifyPut(userId, `/me/tracks?ids=${spotifyTrackId}`);
}

/**
 * Add tracks to playlist
 */
export async function addTracksToPlaylist(
  userId: string,
  spotifyPlaylistId: string,
  spotifyTrackIds: string[]
): Promise<void> {
  const uris = spotifyTrackIds.map((id) => `spotify:track:${id}`);
  await spotifyPost(userId, `/playlists/${spotifyPlaylistId}/tracks`, { uris });
}

/**
 * Create a new playlist
 */
export async function createPlaylist(
  userId: string,
  name: string,
  description?: string,
  isPublic = false
): Promise<SpotifyPlaylist> {
  const account = await getSpotifyAccountForUser(userId);
  if (!account) {
    throw new Error('No Spotify account linked');
  }

  return await spotifyPost<SpotifyPlaylist>(
    userId,
    `/users/${account.spotify_user_id}/playlists`,
    {
      name,
      description,
      public: isPublic,
    }
  );
}
