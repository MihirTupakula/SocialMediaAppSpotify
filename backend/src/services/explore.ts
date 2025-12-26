import { supabaseAdmin } from './supabase';
import {
  getTrackMetadata,
  getRecentlyPlayed,
  getCurrentPlayback,
  SpotifyTrack,
  SpotifyRecentlyPlayedItem,
} from './spotify-encrypted';
import { searchDeezerTrack } from './deezer';

/**
 * Upsert a track from Spotify into the tracks table
 */
export async function upsertTrackFromSpotify(spotifyTrackId: string, userId: string): Promise<number> {
  // Check if track already exists
  const { data: existingTrack } = await supabaseAdmin
    .from('tracks')
    .select('id')
    .eq('spotify_track_id', spotifyTrackId)
    .single();

  if (existingTrack) {
    return existingTrack.id;
  }

  // Fetch track metadata from Spotify
  const spotifyTrack = await getTrackMetadata(userId, spotifyTrackId);

  // Compute highlight_start_ms
  const highlightStartMs = spotifyTrack.duration_ms
    ? Math.floor(spotifyTrack.duration_ms * 0.4)
    : 60000;

  // Fetch preview URL from Deezer
  const artistName = spotifyTrack.artists.map((a) => a.name).join(', ');
  const deezerResult = await searchDeezerTrack(spotifyTrack.name, artistName);
  const previewUrl = deezerResult?.previewUrl || null;

  // Insert track
  const { data: newTrack, error } = await supabaseAdmin
    .from('tracks')
    .insert({
      spotify_track_id: spotifyTrackId,
      name: spotifyTrack.name,
      artist_name: artistName,
      album_name: spotifyTrack.album.name,
      album_art_url: spotifyTrack.album.images[0]?.url || null,
      duration_ms: spotifyTrack.duration_ms,
      preview_url: previewUrl, // Use Deezer MP3 preview instead of Spotify
      highlight_start_ms: highlightStartMs,
    })
    .select('id')
    .single();

  if (error || !newTrack) {
    throw new Error(`Failed to insert track: ${error?.message}`);
  }

  return newTrack.id;
}

/**
 * Record recent plays for a user
 */
export async function recordRecentPlaysForUser(userId: string, limit = 20): Promise<void> {
  const recentPlays = await getRecentlyPlayed(userId, limit);

  for (const item of recentPlays) {
    try {
      // Upsert track
      const trackId = await upsertTrackFromSpotify(item.track.id, userId);

      // Check if snapshot already exists for this user/track/played_at
      const playedAt = new Date(item.played_at).toISOString();
      
      const { data: existingSnapshot } = await supabaseAdmin
        .from('now_playing_snapshots')
        .select('id')
        .eq('user_id', userId)
        .eq('track_id', trackId)
        .eq('played_at', playedAt)
        .single();

      if (!existingSnapshot) {
        // Insert snapshot
        await supabaseAdmin.from('now_playing_snapshots').insert({
          user_id: userId,
          track_id: trackId,
          played_at: playedAt,
          source: 'RECENT',
        });
      }
    } catch (error) {
      console.error(`Failed to record play for track ${item.track.id}:`, error);
      // Continue with next track
    }
  }
}

/**
 * Record current playback as a snapshot (if playing)
 */
export async function recordCurrentPlaybackSnapshot(userId: string): Promise<void> {
  try {
    const playback = await getCurrentPlayback(userId);

    if (!playback || !playback.is_playing || !playback.item) {
      return;
    }

    const track = playback.item;
    const trackId = await upsertTrackFromSpotify(track.id, userId);
    const now = new Date().toISOString();

    // Check if we already have a very recent snapshot for this track
    const { data: recentSnapshot } = await supabaseAdmin
      .from('now_playing_snapshots')
      .select('id')
      .eq('user_id', userId)
      .eq('track_id', trackId)
      .eq('source', 'CURRENT')
      .gte('played_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()) // Within last 5 minutes
      .single();

    if (!recentSnapshot) {
      // Upsert: delete old CURRENT snapshots and insert new one
      await supabaseAdmin
        .from('now_playing_snapshots')
        .delete()
        .eq('user_id', userId)
        .eq('source', 'CURRENT');

      await supabaseAdmin.from('now_playing_snapshots').insert({
        user_id: userId,
        track_id: trackId,
        played_at: now,
        source: 'CURRENT',
      });
    }
  } catch (error) {
    console.error('Failed to record current playback snapshot:', error);
    // Don't throw - this is optional
  }
}

