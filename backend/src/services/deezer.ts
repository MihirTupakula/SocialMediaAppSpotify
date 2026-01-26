import axios from 'axios';
import { supabaseAdmin } from './supabase';

const DEEZER_API_BASE = 'https://api.deezer.com';

export interface DeezerTrackResult {
  deezerTrackId: number;
  previewUrl: string;
  duration: number; // in milliseconds
}

interface DeezerTrack {
  id: number;
  title: string;
  artist: {
    id: number;
    name: string;
  };
  album: {
    id: number;
    title: string;
    cover_medium: string;
    cover_big: string;
  };
  duration: number; // seconds
  preview: string; // 30-second MP3 preview URL
}

interface DeezerSearchResponse {
  data: DeezerTrack[];
  total: number;
}

// =============================================================================
// URL Expiration Handling
// =============================================================================

/**
 * Check if a Deezer preview URL has expired
 * Deezer URLs contain an expiration timestamp in the query string
 * Format: ?hdnea=exp=TIMESTAMP~acl=...
 */
export function isDeezerUrlExpired(url: string): boolean {
  try {
    // Extract expiration timestamp from URL
    // Format: exp=1769387018
    const expMatch = url.match(/exp=(\d+)/);

    if (!expMatch) {
      // No expiration found - assume valid
      return false;
    }

    const expirationTimestamp = parseInt(expMatch[1], 10);
    const nowTimestamp = Math.floor(Date.now() / 1000);

    // Add 60-second buffer to avoid edge cases
    const isExpired = nowTimestamp >= expirationTimestamp - 60;

    if (isExpired) {
      console.log('[deezer] URL_EXPIRED', {
        expirationTimestamp,
        nowTimestamp,
        expiredBy: nowTimestamp - expirationTimestamp,
      });
    }

    return isExpired;
  } catch {
    // On error, assume not expired
    return false;
  }
}

/**
 * Get the expiration timestamp from a Deezer URL
 */
export function getDeezerUrlExpiration(url: string): number | null {
  const expMatch = url.match(/exp=(\d+)/);
  return expMatch ? parseInt(expMatch[1], 10) : null;
}

/**
 * Cache a Deezer preview URL for a track
 */
export async function cacheDeezerPreviewUrl(
  trackId: number,
  url: string
): Promise<void> {
  try {
    await supabaseAdmin
      .from('tracks')
      .update({
        deezer_preview_url: url,
      })
      .eq('id', trackId);

    console.log('[deezer] URL_CACHED', { trackId });
  } catch (err: any) {
    console.error('[deezer] CACHE_ERROR', { trackId, error: err?.message });
  }
}

/**
 * Clear cached Deezer URL for a track (forces refresh on next request)
 */
export async function clearDeezerPreviewCache(trackId: number): Promise<void> {
  try {
    await supabaseAdmin
      .from('tracks')
      .update({ deezer_preview_url: null })
      .eq('id', trackId);

    console.log('[deezer] CACHE_CLEARED', { trackId });
  } catch (err: any) {
    console.error('[deezer] CACHE_CLEAR_ERROR', { trackId, error: err?.message });
  }
}

// =============================================================================
// Search Functions
// =============================================================================

/**
 * Search Deezer for a track by name and artist
 * Returns the preview URL (30-second MP3 clip) for the best match
 *
 * @param trackName - The name of the track
 * @param artistName - The name of the artist
 * @returns DeezerTrackResult or null if not found
 */
export async function searchDeezerTrack(
  trackName: string,
  artistName: string
): Promise<DeezerTrackResult | null> {
  try {
    // Use Deezer's advanced search for accurate matching
    const primaryArtist = artistName.split(',')[0].trim();
    const query = `artist:"${primaryArtist}" track:"${trackName}"`;

    const response = await axios.get(`${DEEZER_API_BASE}/search`, {
      params: { q: query },
      timeout: 5000,
    });

    // Find first track with valid preview URL
    if (response.data.data && response.data.data.length > 0) {
      for (const track of response.data.data) {
        if (track.preview) {
          return {
            deezerTrackId: track.id,
            previewUrl: track.preview,
            duration: track.duration * 1000,
          };
        }
      }
    }

    return null;
  } catch (error: any) {
    console.error('[deezer] API_ERROR', { error: error.message });
    return null;
  }
}

/**
 * Search Deezer for tracks matching the query
 * No authentication required
 */
export async function searchTracks(
  query: string,
  limit: number = 10
): Promise<DeezerTrack[]> {
  try {
    const response = await axios.get<DeezerSearchResponse>(
      `${DEEZER_API_BASE}/search/track`,
      {
        params: {
          q: query,
          limit,
        },
        timeout: 5000,
      }
    );

    return response.data.data || [];
  } catch (error) {
    console.error('[deezer] SEARCH_ERROR', { error });
    return [];
  }
}

// =============================================================================
// String Matching Helpers
// =============================================================================

/**
 * Normalize string for comparison
 * Removes special characters, extra spaces, converts to lowercase
 */
function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove special chars
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
}

/**
 * Simplify track name for better search matching
 * Removes parentheses, brackets, "feat." etc.
 */
function simplifyTrackName(name: string): string {
  return name
    // Remove content in parentheses: "Song (feat. Artist)" -> "Song"
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    // Remove content in brackets: "Song [Remix]" -> "Song"
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    // Remove "feat.", "ft.", "featuring"
    .replace(/\s*(feat\.?|ft\.?|featuring)\s*.*/i, '')
    // Remove special characters
    .replace(/[^\w\s]/g, ' ')
    // Normalize spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Find best matching track from Deezer results
 */
function findBestMatch(
  results: DeezerTrack[],
  trackName: string,
  artistName: string
): (DeezerTrack & { matchType: string }) | null {
  const normalizedTrack = normalizeString(trackName);
  const normalizedArtist = normalizeString(artistName);
  const simplifiedTrack = normalizeString(simplifyTrackName(trackName));

  // 1. Exact match
  for (const result of results) {
    if (!result.preview) continue;

    const deezerTrack = normalizeString(result.title);
    const deezerArtist = normalizeString(result.artist.name);

    if (deezerTrack === normalizedTrack && deezerArtist === normalizedArtist) {
      return { ...result, matchType: 'exact' };
    }
  }

  // 2. Simplified track match
  for (const result of results) {
    if (!result.preview) continue;

    const deezerTrack = normalizeString(result.title);
    const deezerArtist = normalizeString(result.artist.name);

    if (deezerTrack === simplifiedTrack && deezerArtist === normalizedArtist) {
      return { ...result, matchType: 'simplified' };
    }
  }

  // 3. Fuzzy match (contains)
  for (const result of results) {
    if (!result.preview) continue;

    const deezerTrack = normalizeString(result.title);
    const deezerArtist = normalizeString(result.artist.name);

    const trackMatch =
      deezerTrack.includes(simplifiedTrack) ||
      simplifiedTrack.includes(deezerTrack);

    const artistMatch =
      deezerArtist.includes(normalizedArtist) ||
      normalizedArtist.includes(deezerArtist);

    if (trackMatch && artistMatch) {
      return { ...result, matchType: 'fuzzy' };
    }
  }

  return null;
}

// =============================================================================
// Main Preview Lookup Function
// =============================================================================

/**
 * Find a Deezer preview for a track
 * Uses multiple search strategies for better matching
 */
export async function findDeezerPreview(
  trackName: string,
  artistName: string
): Promise<string | null> {
  const t0 = Date.now();
  console.log('[deezer] FIND_PREVIEW_START', { trackName, artistName });

  try {
    // Strategy 1: Full search with track + artist
    let results = await searchTracks(`${trackName} ${artistName}`, 10);

    if (results.length === 0) {
      // Strategy 2: Simplified track name (remove parentheses, brackets, "feat.")
      const simplifiedTrack = simplifyTrackName(trackName);

      if (simplifiedTrack !== trackName && simplifiedTrack.length > 2) {
        console.log('[deezer] FIND_PREVIEW_TRYING_SIMPLIFIED', {
          original: trackName,
          simplified: simplifiedTrack,
        });

        results = await searchTracks(`${simplifiedTrack} ${artistName}`, 10);
      }
    }

    if (results.length === 0) {
      // Strategy 3: Just primary artist (for very obscure tracks)
      const primaryArtist = artistName.split(/[,&]/)[0].trim();
      const simplifiedTrack = simplifyTrackName(trackName);

      console.log('[deezer] FIND_PREVIEW_TRYING_PRIMARY_ARTIST', {
        primaryArtist,
        simplifiedTrack,
      });

      results = await searchTracks(`${simplifiedTrack} ${primaryArtist}`, 10);
    }

    if (results.length === 0) {
      console.log('[deezer] FIND_PREVIEW_NO_RESULTS', {
        trackName,
        artistName,
        ms: Date.now() - t0,
      });
      return null;
    }

    // Find best match
    const match = findBestMatch(results, trackName, artistName);

    if (match?.preview) {
      console.log('[deezer] FIND_PREVIEW_MATCH_FOUND', {
        trackName,
        artistName,
        deezerTrack: match.title,
        deezerArtist: match.artist.name,
        matchType: match.matchType,
        previewUrl: match.preview.substring(0, 80) + '...',
        ms: Date.now() - t0,
      });
      return match.preview;
    }

    // Fallback to first result with preview
    const fallback = results.find((r) => r.preview);
    if (fallback?.preview) {
      console.log('[deezer] FIND_PREVIEW_FALLBACK', {
        trackName,
        artistName,
        deezerTrack: fallback.title,
        deezerArtist: fallback.artist.name,
        previewUrl: fallback.preview.substring(0, 80) + '...',
        ms: Date.now() - t0,
      });
      return fallback.preview;
    }

    console.log('[deezer] FIND_PREVIEW_NO_MATCH', {
      trackName,
      artistName,
      resultsCount: results.length,
      ms: Date.now() - t0,
    });

    return null;
  } catch (error: any) {
    console.error('[deezer] FIND_PREVIEW_ERROR', {
      trackName,
      artistName,
      error: error.message,
      ms: Date.now() - t0,
    });
    return null;
  }
}

/**
 * Get a fresh Deezer preview URL
 * Will return cached URL if not expired, otherwise fetches new one
 */
export async function getFreshDeezerPreview(
  trackId: number,
  trackName: string,
  artistName: string,
  cachedUrl: string | null
): Promise<string | null> {
  // If we have a cached URL that's not expired, use it
  if (cachedUrl && !isDeezerUrlExpired(cachedUrl)) {
    console.log('[deezer] USING_CACHED_URL', {
      trackId,
      isExpired: false,
    });
    return cachedUrl;
  }

  // Otherwise, fetch a fresh URL
  console.log('[deezer] FETCHING_FRESH_URL', {
    trackId,
    trackName,
    wasExpired: cachedUrl ? 'yes' : 'no_cache',
  });

  const freshUrl = await findDeezerPreview(trackName, artistName);

  // Cache the fresh URL if found
  if (freshUrl) {
    cacheDeezerPreviewUrl(trackId, freshUrl).catch(() => {});
  }

  return freshUrl;
}

/**
 * Validate that a Deezer preview URL is accessible
 */
export async function validatePreviewUrl(url: string): Promise<boolean> {
  try {
    const response = await axios.head(url, { timeout: 3000 });
    return response.status === 200;
  } catch {
    return false;
  }
}
