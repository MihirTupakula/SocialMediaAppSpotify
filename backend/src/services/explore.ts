import { supabaseAdmin } from './supabase';
import {
  getTrackMetadata,
  getRecentlyPlayed,
  getCurrentPlayback,
  SpotifyTrack,
} from './spotify-encrypted';
import { searchDeezerTrack } from './deezer';
import { getHighResArtwork, iTunesTrack } from './itunes';
import { findSpotifyMatch } from './spotify-itunes-match';

/**
 * Upsert a track from iTunes into the tracks table
 * Includes Spotify matching for "Save to Spotify" feature
 * 
 * Handles three cases:
 * 1. Track exists by iTunes ID → return existing
 * 2. Track exists by Spotify ID → update with iTunes data
 * 3. Track doesn't exist → insert new track
 */
export async function upsertTrackFromiTunes(
  itunesTrack: {
    trackId: string;
    name: string;
    artistName: string;
    albumName: string;
    previewUrl: string;
    artworkUrl: string;
    durationMs: number;
    genre?: string;
  },
  userId: string
): Promise<number> {
  // Step 1: Check if track already exists by iTunes ID
  const { data: existingByItunes } = await supabaseAdmin
    .from('tracks')
    .select('id')
    .eq('itunes_track_id', itunesTrack.trackId)
    .single();

  if (existingByItunes) {
    console.log('[explore] ITUNES_TRACK_EXISTS', {
      trackId: existingByItunes.id,
      itunesTrackId: itunesTrack.trackId,
    });
    return existingByItunes.id;
  }

  // Step 2: Try to find matching Spotify track for "Save to Spotify" feature
  let spotifyTrackId: string | null = null;
  try {
    const match = await findSpotifyMatch(userId, {
      trackName: itunesTrack.name,
      artistName: itunesTrack.artistName,
      albumName: itunesTrack.albumName,
      durationMs: itunesTrack.durationMs,
    });
    
    if (match.confidence !== 'none' && match.spotifyTrackId) {
      spotifyTrackId = match.spotifyTrackId;
      console.log('[explore] SPOTIFY_MATCH_FOUND', {
        itunesTrackId: itunesTrack.trackId,
        spotifyTrackId,
        confidence: match.confidence,
      });
    }
  } catch (error: any) {
    // Non-blocking - "Save to Spotify" just won't work for this track
    console.warn('[explore] SPOTIFY_MATCH_ERROR', {
      itunesTrackId: itunesTrack.trackId,
      error: error.message,
    });
  }

  // Step 3: If Spotify match found, check if track exists by Spotify ID
  if (spotifyTrackId) {
    const { data: existingBySpotify } = await supabaseAdmin
      .from('tracks')
      .select('id, itunes_track_id')
      .eq('spotify_track_id', spotifyTrackId)
      .single();

    if (existingBySpotify) {
      // Track exists by Spotify ID - update it with iTunes data
      console.log('[explore] SPOTIFY_TRACK_EXISTS_UPDATING', {
        trackId: existingBySpotify.id,
        spotifyTrackId,
        existingItunesId: existingBySpotify.itunes_track_id,
        newItunesId: itunesTrack.trackId,
      });

      // Update track with iTunes-specific fields
      const { data: updatedTrack, error: updateError } = await supabaseAdmin
        .from('tracks')
        .update({
          itunes_track_id: itunesTrack.trackId,
          itunes_preview_url: itunesTrack.previewUrl,
          itunes_artwork_url: itunesTrack.artworkUrl,
          // Update other fields if they're missing or if iTunes data is better
          name: itunesTrack.name,
          artist_name: itunesTrack.artistName,
          album_name: itunesTrack.albumName,
          album_art_url: itunesTrack.artworkUrl, // Prefer iTunes artwork (often higher res)
          duration_ms: itunesTrack.durationMs,
          highlight_start_ms: Math.floor(itunesTrack.durationMs * 0.4),
        })
        .eq('id', existingBySpotify.id)
        .select('id')
        .single();

      if (updateError || !updatedTrack) {
        throw new Error(`Failed to update track: ${updateError?.message}`);
      }

      console.log('[explore] ITUNES_TRACK_UPDATED', {
        trackId: updatedTrack.id,
        itunesTrackId: itunesTrack.trackId,
        spotifyTrackId,
        name: itunesTrack.name,
      });

      return updatedTrack.id;
    }
  }

  // Step 4: Track doesn't exist - insert new track
  const { data: newTrack, error } = await supabaseAdmin
    .from('tracks')
    .insert({
      itunes_track_id: itunesTrack.trackId,
      spotify_track_id: spotifyTrackId, // Can be null if no Spotify match
      name: itunesTrack.name,
      artist_name: itunesTrack.artistName,
      album_name: itunesTrack.albumName,
      album_art_url: itunesTrack.artworkUrl,
      itunes_preview_url: itunesTrack.previewUrl,
      itunes_artwork_url: itunesTrack.artworkUrl,
      duration_ms: itunesTrack.durationMs,
      highlight_start_ms: Math.floor(itunesTrack.durationMs * 0.4),
    })
    .select('id')
    .single();

  if (error || !newTrack) {
    throw new Error(`Failed to insert track: ${error?.message}`);
  }

  console.log('[explore] ITUNES_TRACK_CREATED', {
    trackId: newTrack.id,
    itunesTrackId: itunesTrack.trackId,
    spotifyTrackId,
    name: itunesTrack.name,
  });

  return newTrack.id;
}

/**
 * Upsert a track from Spotify into the tracks table
 * Legacy function - kept for backward compatibility and Spotify-based features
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

  // Fetch preview URL from Deezer (legacy fallback)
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
      preview_url: previewUrl, // Deezer preview for legacy tracks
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
 * Legacy function - uses Spotify recent plays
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
 * Legacy function - uses Spotify current playback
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
