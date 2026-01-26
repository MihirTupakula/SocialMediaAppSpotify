/**
 * iTunes Search API Service
 * 
 * Uses Apple's iTunes Search API for music search and preview URLs.
 * NO authentication required - public API.
 * 
 * API Documentation: https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/
 * 
 * Rate Limits: ~20 requests/minute (undocumented, be conservative)
 * Preview URLs: 30-second AAC/M4A files, stable URLs (don't expire)
 */

const ITUNES_SEARCH_URL = 'https://itunes.apple.com/search';
const ITUNES_LOOKUP_URL = 'https://itunes.apple.com/lookup';

/**
 * iTunes track result from Search API
 */
export interface iTunesTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName: string; // Album name
  artworkUrl30?: string;
  artworkUrl60?: string;
  artworkUrl100: string;
  previewUrl: string; // 30-second AAC preview
  trackTimeMillis: number;
  primaryGenreName: string;
  releaseDate: string; // ISO date
  isStreamable: boolean;
  trackExplicitness: 'explicit' | 'cleaned' | 'notExplicit';
  // Additional fields
  collectionId?: number;
  artistId?: number;
  trackViewUrl?: string; // Link to iTunes/Apple Music
  collectionViewUrl?: string;
}

/**
 * iTunes Search API response
 */
interface iTunesSearchResponse {
  resultCount: number;
  results: iTunesTrack[];
}

/**
 * Search for tracks using iTunes Search API
 * No authentication required.
 * 
 * @param query - Search query (track name, artist, etc.)
 * @param limit - Max results (1-200, default 20)
 * @param country - ISO country code (default 'US')
 * @returns Array of iTunes tracks with preview URLs
 */
export async function searchTracks(
  query: string,
  limit: number = 20,
  country: string = 'US'
): Promise<iTunesTrack[]> {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'song',
    limit: Math.min(Math.max(limit, 1), 200).toString(),
    country: country,
  });

  const url = `${ITUNES_SEARCH_URL}?${params.toString()}`;
  
  console.log('[itunes] SEARCH_REQUEST', { query, limit, country, url });
  const t0 = Date.now();

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`iTunes API error: ${response.status} ${response.statusText}`);
    }

    const data: iTunesSearchResponse = await response.json();
    
    // Filter out tracks without preview URLs or not streamable
    const filteredResults = data.results.filter(
      track => track.previewUrl && track.isStreamable
    );

    console.log('[itunes] SEARCH_RESPONSE', {
      query,
      totalResults: data.resultCount,
      filteredResults: filteredResults.length,
      ms: Date.now() - t0,
    });

    return filteredResults;
  } catch (error: any) {
    console.error('[itunes] SEARCH_ERROR', {
      query,
      error: error.message,
      ms: Date.now() - t0,
    });
    throw error;
  }
}

/**
 * Lookup a single track by iTunes trackId
 * 
 * @param trackId - iTunes trackId
 * @param country - ISO country code (default 'US')
 * @returns iTunes track or null if not found
 */
export async function getTrackById(
  trackId: string | number,
  country: string = 'US'
): Promise<iTunesTrack | null> {
  const params = new URLSearchParams({
    id: trackId.toString(),
    country: country,
  });

  const url = `${ITUNES_LOOKUP_URL}?${params.toString()}`;
  
  console.log('[itunes] LOOKUP_REQUEST', { trackId, country });
  const t0 = Date.now();

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`iTunes API error: ${response.status} ${response.statusText}`);
    }

    const data: iTunesSearchResponse = await response.json();
    
    const track = data.results[0] || null;
    
    console.log('[itunes] LOOKUP_RESPONSE', {
      trackId,
      found: !!track,
      ms: Date.now() - t0,
    });

    return track;
  } catch (error: any) {
    console.error('[itunes] LOOKUP_ERROR', {
      trackId,
      error: error.message,
      ms: Date.now() - t0,
    });
    throw error;
  }
}

/**
 * Get higher resolution artwork URL from iTunes artworkUrl100
 * iTunes artwork URLs follow the pattern: .../source/100x100bb.jpg
 * We can replace the size to get different resolutions.
 * 
 * @param artworkUrl100 - Original 100x100 artwork URL
 * @param size - Desired size (e.g., 300, 600, 1200)
 * @returns Modified URL with requested size
 */
export function getHighResArtwork(artworkUrl100: string, size: number = 600): string {
  if (!artworkUrl100) return artworkUrl100;
  return artworkUrl100.replace('100x100bb', `${size}x${size}bb`);
}

/**
 * Transform iTunes track to our unified format for API responses
 */
export function transformiTunesTrack(track: iTunesTrack) {
  return {
    id: track.trackId.toString(),
    source: 'itunes' as const,
    name: track.trackName,
    artists: [{ name: track.artistName }],
    album: {
      name: track.collectionName,
      images: [
        { url: getHighResArtwork(track.artworkUrl100, 640), height: 640, width: 640 },
        { url: getHighResArtwork(track.artworkUrl100, 300), height: 300, width: 300 },
        { url: track.artworkUrl100, height: 100, width: 100 },
      ],
    },
    duration_ms: track.trackTimeMillis,
    preview_url: track.previewUrl,
    genre: track.primaryGenreName,
    release_date: track.releaseDate,
    explicit: track.trackExplicitness === 'explicit',
    external_url: track.trackViewUrl,
  };
}

