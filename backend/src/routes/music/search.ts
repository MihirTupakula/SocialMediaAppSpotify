/**
 * Music Search Route
 * 
 * Uses iTunes Search API for track search.
 * NO authentication required - public API.
 */

import { Router, Response, Request } from 'express';
import { searchTracks, transformiTunesTrack } from '../../services/itunes';

const router = Router();

/**
 * Transformed track response format
 */
export interface MusicSearchTrack {
  id: string;
  source: 'itunes';
  name: string;
  artists: { name: string }[];
  album: {
    name: string;
    images: { url: string; height: number; width: number }[];
  };
  duration_ms: number;
  preview_url: string;
  genre?: string;
  release_date?: string;
  explicit: boolean;
  external_url?: string;
}

export interface MusicSearchResponse {
  tracks: MusicSearchTrack[];
}

interface SearchQuery {
  q?: string;
  limit?: string;
  country?: string;
}

/**
 * GET /api/music/search
 * Search for tracks using iTunes Search API
 * 
 * Query params:
 *   - q: Search query (required, min 2 chars)
 *   - limit: Max results (optional, default 20, max 50)
 *   - country: ISO country code (optional, default 'US')
 * 
 * NO authentication required - public API
 */
router.get(
  '/',
  async (req: Request<{}, MusicSearchResponse, {}, SearchQuery>, res: Response<MusicSearchResponse | { error: string }>) => {
    const t0 = Date.now();
    const requestId = Math.random().toString(16).slice(2);

    try {
      const { q, limit = '20', country = 'US' } = req.query;

      console.log('[music/search] REQUEST', {
        requestId,
        q,
        limit,
        country,
        ts: Date.now(),
      });

      // Validate query
      if (!q || typeof q !== 'string' || q.trim().length < 2) {
        res.status(400).json({
          error: 'Search query (q) must be at least 2 characters',
        });
        return;
      }

      // Parse and clamp limit
      const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);

      // Search iTunes
      const itunesTracks = await searchTracks(q.trim(), limitNum, country);

      // Transform to unified format
      const tracks: MusicSearchTrack[] = itunesTracks.map(transformiTunesTrack);

      console.log('[music/search] RESPONSE', {
        requestId,
        q,
        resultCount: tracks.length,
        ms: Date.now() - t0,
      });

      res.json({ tracks });

    } catch (error: any) {
      console.error('[music/search] ERROR', {
        requestId,
        error: error.message,
        stack: error.stack,
        ms: Date.now() - t0,
      });

      res.status(500).json({
        error: error.message || 'Search failed',
      });
    }
  }
);

export default router;

