/**
 * Spotify-iTunes Matching Service
 * 
 * Matches iTunes tracks to Spotify tracks for "Save to Spotify" functionality.
 * Uses fuzzy matching on track name, artist, and duration.
 */

import { searchTracks as spotifySearch } from './spotify-encrypted';

export interface MatchResult {
  spotifyTrackId: string | null;
  confidence: 'high' | 'medium' | 'low' | 'none';
  matchedTrack?: {
    name: string;
    artist: string;
    durationMs: number;
  };
}

interface TrackToMatch {
  trackName: string;
  artistName: string;
  albumName?: string;
  durationMs?: number;
}

/**
 * Normalize string for comparison
 * - Lowercase
 * - Remove special characters
 * - Remove common suffixes like "(Remastered)", "(feat. ...)", etc.
 */
function normalizeForComparison(str: string): string {
  return str
    .toLowerCase()
    .replace(/\(feat\..*?\)/gi, '')
    .replace(/\(ft\..*?\)/gi, '')
    .replace(/\(with.*?\)/gi, '')
    .replace(/\(remaster.*?\)/gi, '')
    .replace(/\(deluxe.*?\)/gi, '')
    .replace(/\(bonus.*?\)/gi, '')
    .replace(/\(live.*?\)/gi, '')
    .replace(/\(acoustic.*?\)/gi, '')
    .replace(/\(remix.*?\)/gi, '')
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if two strings are similar (fuzzy match)
 */
function stringsMatch(a: string, b: string): boolean {
  const normalizedA = normalizeForComparison(a);
  const normalizedB = normalizeForComparison(b);
  
  // Exact match
  if (normalizedA === normalizedB) return true;
  
  // One contains the other
  if (normalizedA.includes(normalizedB) || normalizedB.includes(normalizedA)) return true;
  
  // Check for significant overlap (at least 80% of words match)
  const wordsA = normalizedA.split(' ').filter(w => w.length > 2);
  const wordsB = normalizedB.split(' ').filter(w => w.length > 2);
  
  if (wordsA.length === 0 || wordsB.length === 0) return false;
  
  const matchingWords = wordsA.filter(w => wordsB.includes(w));
  const matchRatio = matchingWords.length / Math.min(wordsA.length, wordsB.length);
  
  return matchRatio >= 0.8;
}

/**
 * Find matching Spotify track for an iTunes track
 * 
 * @param userId - User ID for Spotify API authentication
 * @param itunesTrack - iTunes track info to match
 * @returns Match result with Spotify track ID and confidence level
 */
export async function findSpotifyMatch(
  userId: string,
  itunesTrack: TrackToMatch
): Promise<MatchResult> {
  console.log('[spotify-match] MATCH_REQUEST', {
    trackName: itunesTrack.trackName,
    artistName: itunesTrack.artistName,
  });

  const t0 = Date.now();

  try {
    // Search Spotify with track + artist
    const query = `track:${itunesTrack.trackName} artist:${itunesTrack.artistName}`;
    const spotifyResults = await spotifySearch(userId, query, 5);

    if (spotifyResults.length === 0) {
      // Try simpler search without field specifiers
      const simpleQuery = `${itunesTrack.trackName} ${itunesTrack.artistName}`;
      const simpleResults = await spotifySearch(userId, simpleQuery, 5);
      
      if (simpleResults.length === 0) {
        console.log('[spotify-match] NO_RESULTS', {
          trackName: itunesTrack.trackName,
          artistName: itunesTrack.artistName,
          ms: Date.now() - t0,
        });
        return { spotifyTrackId: null, confidence: 'none' };
      }
      
      // Use simple results
      spotifyResults.push(...simpleResults);
    }

    // Find best match
    for (const track of spotifyResults) {
      const spotifyTrackName = track.name;
      const spotifyArtist = track.artists[0]?.name || '';
      const spotifyDuration = track.duration_ms;

      const nameMatch = stringsMatch(itunesTrack.trackName, spotifyTrackName);
      const artistMatch = stringsMatch(itunesTrack.artistName, spotifyArtist);
      
      // Duration match: within 5 seconds
      const durationMatch = !itunesTrack.durationMs ||
        Math.abs(spotifyDuration - itunesTrack.durationMs) < 5000;

      // High confidence: name + artist + duration all match
      if (nameMatch && artistMatch && durationMatch) {
        console.log('[spotify-match] MATCH_FOUND', {
          confidence: 'high',
          itunesTrack: itunesTrack.trackName,
          spotifyTrack: spotifyTrackName,
          spotifyId: track.id,
          ms: Date.now() - t0,
        });
        return {
          spotifyTrackId: track.id,
          confidence: 'high',
          matchedTrack: {
            name: spotifyTrackName,
            artist: spotifyArtist,
            durationMs: spotifyDuration,
          },
        };
      }

      // Medium confidence: name + artist match (duration doesn't match or missing)
      if (nameMatch && artistMatch) {
        console.log('[spotify-match] MATCH_FOUND', {
          confidence: 'medium',
          itunesTrack: itunesTrack.trackName,
          spotifyTrack: spotifyTrackName,
          spotifyId: track.id,
          ms: Date.now() - t0,
        });
        return {
          spotifyTrackId: track.id,
          confidence: 'medium',
          matchedTrack: {
            name: spotifyTrackName,
            artist: spotifyArtist,
            durationMs: spotifyDuration,
          },
        };
      }
    }

    // Low confidence: return first result if available
    if (spotifyResults.length > 0) {
      const firstResult = spotifyResults[0];
      console.log('[spotify-match] MATCH_FOUND', {
        confidence: 'low',
        itunesTrack: itunesTrack.trackName,
        spotifyTrack: firstResult.name,
        spotifyId: firstResult.id,
        ms: Date.now() - t0,
      });
      return {
        spotifyTrackId: firstResult.id,
        confidence: 'low',
        matchedTrack: {
          name: firstResult.name,
          artist: firstResult.artists[0]?.name || '',
          durationMs: firstResult.duration_ms,
        },
      };
    }

    return { spotifyTrackId: null, confidence: 'none' };

  } catch (error: any) {
    console.error('[spotify-match] MATCH_ERROR', {
      trackName: itunesTrack.trackName,
      artistName: itunesTrack.artistName,
      error: error.message,
      ms: Date.now() - t0,
    });
    
    // Don't throw - "Save to Spotify" just won't work for this track
    return { spotifyTrackId: null, confidence: 'none' };
  }
}

/**
 * Batch match multiple iTunes tracks to Spotify
 * Uses parallel requests with rate limiting
 */
export async function batchFindSpotifyMatches(
  userId: string,
  tracks: TrackToMatch[]
): Promise<Map<string, MatchResult>> {
  const results = new Map<string, MatchResult>();
  
  // Process in batches of 5 with 500ms delay between batches
  const batchSize = 5;
  
  for (let i = 0; i < tracks.length; i += batchSize) {
    const batch = tracks.slice(i, i + batchSize);
    
    const batchResults = await Promise.all(
      batch.map(track => findSpotifyMatch(userId, track))
    );
    
    batch.forEach((track, index) => {
      const key = `${track.trackName}|${track.artistName}`;
      results.set(key, batchResults[index]);
    });
    
    // Rate limit: wait 500ms between batches
    if (i + batchSize < tracks.length) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  return results;
}

