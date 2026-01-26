import axios, { AxiosInstance } from 'axios';
import { supabaseAdmin } from './supabase';
import { env } from '../config';
import { encryptToken, decryptToken, EncryptedToken } from './token-encryption';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_AUTH_BASE = 'https://accounts.spotify.com';

export interface SpotifyAccountRow {
  id: string;
  user_id: string;
  spotify_user_id: string;
  // Encrypted fields (new)
  access_token_encrypted?: string;
  access_token_iv?: string;
  access_token_tag?: string;
  refresh_token_encrypted?: string;
  refresh_token_iv?: string;
  refresh_token_tag?: string;
  // Plaintext fields (legacy - for migration)
  access_token?: string;
  refresh_token?: string;
  expires_at?: string;
  token_expires_at?: string;
  scopes?: string[];
  last_refreshed_at?: string;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: Array<{ name: string; id?: string }>;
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
  progress_ms?: number;
  context?: {
    type: string;
    uri: string;
  };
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

// Thread-safe token refresh locks
const tokenRefreshLocks = new Map<string, Promise<string>>();

/**
 * Check if encryption is enabled
 */
function isEncryptionEnabled(): boolean {
  return !!env.SPOTIFY_TOKEN_ENCRYPTION_KEY;
}

/**
 * Get decrypted access token from account row
 */
function getDecryptedAccessToken(account: SpotifyAccountRow): string {
  if (isEncryptionEnabled() && account.access_token_encrypted) {
    // Use encrypted token
    return decryptToken({
      encrypted: account.access_token_encrypted,
      iv: account.access_token_iv!,
      tag: account.access_token_tag!,
    });
  } else if (account.access_token) {
    // Legacy plaintext token (during migration)
    return account.access_token;
  } else {
    throw new Error('No access token found');
  }
}

/**
 * Get decrypted refresh token from account row
 */
function getDecryptedRefreshToken(account: SpotifyAccountRow): string {
  if (isEncryptionEnabled() && account.refresh_token_encrypted) {
    // Use encrypted token
    return decryptToken({
      encrypted: account.refresh_token_encrypted,
      iv: account.refresh_token_iv!,
      tag: account.refresh_token_tag!,
    });
  } else if (account.refresh_token) {
    // Legacy plaintext token (during migration)
    return account.refresh_token;
  } else {
    throw new Error('No refresh token found');
  }
}

/**
 * Store encrypted tokens in database
 * Handles both INSERT and UPDATE
 */
export async function storeEncryptedTokens(
  userId: string,
  spotifyUserId: string,
  accessToken: string,
  refreshToken: string,
  expiresIn: number,
  scopes?: string[]
): Promise<void> {
  console.log('🔐 storeEncryptedTokens called');
  console.log('  userId:', userId);
  console.log('  spotifyUserId:', spotifyUserId);
  console.log('  accessToken length:', accessToken?.length);
  console.log('  refreshToken length:', refreshToken?.length);
  console.log('  expiresIn:', expiresIn);
  console.log('  scopes:', scopes);
  console.log('  isEncryptionEnabled:', isEncryptionEnabled());

  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  const now = new Date().toISOString();

  console.log('  expiresAt:', expiresAt);
  console.log('  now:', now);

  if (isEncryptionEnabled()) {
    console.log('🔒 Encryption is enabled, encrypting tokens...');

    // Encrypt tokens
    const encryptedAccess = encryptToken(accessToken);
    const encryptedRefresh = encryptToken(refreshToken);

    console.log('  encryptedAccess.encrypted length:', encryptedAccess.encrypted.length);
    console.log('  encryptedAccess.iv length:', encryptedAccess.iv.length);
    console.log('  encryptedAccess.tag length:', encryptedAccess.tag.length);
    console.log('  encryptedRefresh.encrypted length:', encryptedRefresh.encrypted.length);
    console.log('  encryptedRefresh.iv length:', encryptedRefresh.iv.length);
    console.log('  encryptedRefresh.tag length:', encryptedRefresh.tag.length);

    const updateData = {
      user_id: userId,
      spotify_user_id: spotifyUserId,
      access_token_encrypted: encryptedAccess.encrypted,
      access_token_iv: encryptedAccess.iv,
      access_token_tag: encryptedAccess.tag,
      refresh_token_encrypted: encryptedRefresh.encrypted,
      refresh_token_iv: encryptedRefresh.iv,
      refresh_token_tag: encryptedRefresh.tag,
      token_expires_at: expiresAt,
      scopes: scopes || [],
      last_refreshed_at: now,
      // Clear legacy plaintext fields if they exist
      access_token: null,
      refresh_token: null,
      expires_at: null,
    };

    console.log('📝 Upserting encrypted tokens to database...');
    console.log('  updateData keys:', Object.keys(updateData));

    // Use upsert to handle both insert and update
    const { data, error } = await supabaseAdmin
      .from('spotify_accounts')
      .upsert(updateData, {
        onConflict: 'user_id',
      })
      .select();

    if (error) {
      console.error('❌ Database upsert error:', error);
      throw error;
    }

    console.log('✅ Upsert successful');
    console.log('  Returned data:', data);
  } else {
    // Store plaintext (not recommended, but for backward compatibility)
    console.warn('⚠️  WARNING: Storing tokens in plaintext. Set SPOTIFY_TOKEN_ENCRYPTION_KEY to enable encryption.');

    const updateData = {
      user_id: userId,
      spotify_user_id: spotifyUserId,
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: expiresAt,
      token_expires_at: expiresAt,
      scopes: scopes || [],
      last_refreshed_at: now,
    };

    console.log('📝 Upserting plaintext tokens to database...');

    // Use upsert to handle both insert and update
    const { data, error } = await supabaseAdmin
      .from('spotify_accounts')
      .upsert(updateData, {
        onConflict: 'user_id',
      })
      .select();

    if (error) {
      console.error('❌ Database upsert error:', error);
      throw error;
    }

    console.log('✅ Upsert successful');
    console.log('  Returned data:', data);
  }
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
 * Thread-safe: prevents multiple concurrent refreshes for the same user
 */
export async function ensureValidAccessToken(userId: string): Promise<string> {
  // Check if refresh is already in progress
  if (tokenRefreshLocks.has(userId)) {
    return tokenRefreshLocks.get(userId)!;
  }
  
  const account = await getSpotifyAccountForUser(userId);
  
  if (!account) {
    console.error(`❌ No Spotify account found for user ${userId}`);
    throw new Error('No Spotify account linked. Please connect your Spotify account first.');
  }

  // Get expiration time (prefer token_expires_at, fallback to expires_at)
  const expiresAtStr = account.token_expires_at || account.expires_at;
  if (!expiresAtStr) {
    throw new Error('Token expiration time not found');
  }
  
  const expiresAt = new Date(expiresAtStr).getTime();
  const now = Date.now();
  const buffer = 5 * 60 * 1000; // 5 minutes buffer

  // If token is still valid, return it
  if (expiresAt > now + buffer) {
    return getDecryptedAccessToken(account);
  }

  // Token expired or expiring soon, refresh it
  const refreshPromise = (async () => {
    try {
      const refreshToken = getDecryptedRefreshToken(account);
      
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

      const { access_token, expires_in, refresh_token: newRefreshToken, scope } = response.data;

      // Store new tokens (encrypted if enabled)
      await storeEncryptedTokens(
        userId,
        account.spotify_user_id,
        access_token,
        newRefreshToken || refreshToken, // Some refreshes don't return new refresh_token
        expires_in,
        scope ? scope.split(' ') : undefined
      );

      return access_token;
    } catch (error: any) {
      console.error(`Token refresh failed for user ${userId}:`, error.response?.data || error.message);
      
      // If refresh fails, it might be invalid - user needs to reconnect
      if (error.response?.status === 400) {
        throw new Error('Refresh token invalid. Please reconnect your Spotify account.');
      }
      
      throw error;
    } finally {
      // Remove lock
      tokenRefreshLocks.delete(userId);
    }
  })();
  
  // Store lock
  tokenRefreshLocks.set(userId, refreshPromise);
  
  return refreshPromise;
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
  try {
  const client = await getSpotifyClient(userId);
  const response = await client.get(path, { params });
  return response.data;
  } catch (error: any) {
    // Handle 401 Unauthorized from Spotify API
    if (error.response?.status === 401) {
      console.error(`Spotify API 401 error for user ${userId}:`, error.response?.data);
      
      // Check if user has Spotify account
      const account = await getSpotifyAccountForUser(userId);
      if (!account) {
        throw new Error('No Spotify account linked. Please connect your Spotify account first.');
      }
      
      // Token might be invalid - the token refresh should have happened in getSpotifyClient
      // If we still get 401, the refresh token is likely invalid
      throw new Error('Spotify authentication failed. Please reconnect your Spotify account.');
    }
    
    // Re-throw other errors (including "No Spotify account linked" from ensureValidAccessToken)
    throw error;
  }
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
export async function spotifyPut<T>(userId: string, path: string, body?: any, params?: Record<string, any>): Promise<T> {
  try {
    const client = await getSpotifyClient(userId);
    const response = await client.put(path, body, { params });
    return response.data;
  } catch (error: any) {
    // Handle 401 Unauthorized from Spotify API
    if (error.response?.status === 401) {
      console.error(`Spotify API 401 error for user ${userId} on PUT ${path}:`, {
        error: error.response?.data,
        requestBody: body,
        requestParams: params,
      });
      
      // Check if user has Spotify account
      const account = await getSpotifyAccountForUser(userId);
      if (!account) {
        throw new Error('No Spotify account linked. Please connect your Spotify account first.');
      }
      
      // Check if error is due to missing scopes
      const errorData = error.response?.data;
      const errorMessage = errorData?.error?.message || errorData?.error || '';
      
      // Common scope-related errors
      if (
        errorMessage.includes('insufficient_scope') ||
        errorMessage.includes('scope') ||
        path.includes('/me/player')
      ) {
        throw new Error(
          'Missing required Spotify permissions. Please reconnect your Spotify account to grant playback control permissions.'
        );
      }
      
      // Token might be invalid - the token refresh should have happened in getSpotifyClient
      // If we still get 401, the refresh token is likely invalid or missing scopes
      throw new Error('Spotify authentication failed. Please reconnect your Spotify account.');
    }
    
    // Re-throw other errors
    throw error;
  }
}

/**
 * Required scopes for playback control
 */
export const PLAYBACK_REQUIRED_SCOPES = [
  'user-modify-playback-state',
  'streaming',
];

/**
 * Check if user's token has required scopes
 */
export async function checkSpotifyScopes(
  userId: string,
  requiredScopes: string[]
): Promise<{ hasAll: boolean; missing: string[]; currentScopes: string[] }> {
  const account = await getSpotifyAccountForUser(userId);
  
  if (!account) {
    throw new Error('No Spotify account linked');
  }
  
  const currentScopes = account.scopes || [];
  const missing = requiredScopes.filter(scope => !currentScopes.includes(scope));
  
  return {
    hasAll: missing.length === 0,
    missing,
    currentScopes,
  };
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
 * Get track metadata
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

