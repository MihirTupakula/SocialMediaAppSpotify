import { supabaseAdmin } from './supabase';
import { ensureValidAccessToken, getCurrentPlayback, SpotifyPlaybackState } from './spotify-encrypted';
import axios from 'axios';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

interface CurrentlyPlaying {
  is_playing: boolean;
  item?: {
    id: string;
    name: string;
    artists: Array<{ name: string; id: string }>;
    album: { name: string; images: Array<{ url: string }> };
    duration_ms: number;
  };
  progress_ms?: number;
  context?: {
    type: string;
    uri: string;
  };
  timestamp?: number;
}

/**
 * Cache track metadata in tracks_cache table
 */
async function cacheTrackMetadata(track: CurrentlyPlaying['item']): Promise<void> {
  if (!track) return;
  
  const artists = track.artists.map(a => ({
    name: a.name,
    spotify_id: a.id || null,
  }));
  
  await supabaseAdmin.from('tracks_cache').upsert({
    spotify_track_id: track.id,
    name: track.name,
    artists: artists as any,
    album_name: track.album.name,
    album_art_url: track.album.images[0]?.url || '',
    duration_ms: track.duration_ms,
    cached_at: new Date().toISOString(),
    cache_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
  }, {
    onConflict: 'spotify_track_id',
  });
}

/**
 * Fetches current playback from Spotify and updates listening_sessions
 * Should be called:
 * 1. When user opens app (on-demand)
 * 2. Via cron job for active users (every 30-60s)
 */
export async function syncUserListeningState(userId: string): Promise<void> {
  try {
    const accessToken = await ensureValidAccessToken(userId);
    
    // Fetch current playback from Spotify
    const response = await axios.get(
      `${SPOTIFY_API_BASE}/me/player/currently-playing`,
      {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      }
    );
    
    // Mark all previous sessions as not currently playing
    await supabaseAdmin
      .from('listening_sessions')
      .update({ is_currently_playing: false })
      .eq('user_id', userId)
      .eq('is_currently_playing', true);
    
    if (response.status === 204) {
      // Nothing playing - update last check time
      await supabaseAdmin
        .from('users')
        .update({ last_listening_check: new Date().toISOString() })
        .eq('id', userId);
      return;
    }
    
    if (!response.ok) {
      throw new Error(`Spotify API error: ${response.status}`);
    }
    
    const data: CurrentlyPlaying = response.data;
    
    if (data.is_playing && data.item) {
      // Cache track metadata if not exists
      await cacheTrackMetadata(data.item);
      
      // Create new listening session
      await supabaseAdmin.from('listening_sessions').insert({
        user_id: userId,
        spotify_track_id: data.item.id,
        started_at: new Date().toISOString(),
        is_currently_playing: true,
        context_type: data.context?.type || null,
        context_uri: data.context?.uri || null,
        progress_ms: data.progress_ms || null,
      });
    }
    
    // Update user's last check timestamp
    await supabaseAdmin
      .from('users')
      .update({ last_listening_check: new Date().toISOString() })
      .eq('id', userId);
      
  } catch (error: any) {
    console.error(`Failed to sync listening state for user ${userId}:`, error.message);
    // Don't throw - we don't want to fail the entire batch
    // But log it for monitoring
  }
}

/**
 * Batch sync for multiple users
 * Use this in cron jobs
 */
export async function syncActiveUsersListeningState(): Promise<void> {
  // Get users who were active in last 10 minutes
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  
  const { data: activeUsers, error } = await supabaseAdmin
    .from('users')
    .select('id')
    .gte('last_listening_check', tenMinutesAgo)
    .or('last_listening_check.is.null');
    
  if (error) {
    console.error('Error fetching active users:', error);
    return;
  }
  
  if (!activeUsers || activeUsers.length === 0) {
    return;
  }
  
  console.log(`Syncing listening state for ${activeUsers.length} active users...`);
  
  // Sync in parallel with concurrency limit
  const BATCH_SIZE = 10;
  for (let i = 0; i < activeUsers.length; i += BATCH_SIZE) {
    const batch = activeUsers.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(user => syncUserListeningState(user.id))
    );
    
    // Small delay between batches to avoid rate limits
    if (i + BATCH_SIZE < activeUsers.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('Listening state sync completed');
}

/**
 * End a listening session (when user stops playing)
 */
export async function endListeningSession(userId: string, sessionId: string): Promise<void> {
  await supabaseAdmin
    .from('listening_sessions')
    .update({
      is_currently_playing: false,
      ended_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('user_id', userId);
}

