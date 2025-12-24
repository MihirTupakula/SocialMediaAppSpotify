import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import { searchTracks } from '../../services/spotify-encrypted';

const router = Router();

export interface SearchTracksQuery {
  q: string;
  limit?: string;
}

export interface SearchTracksResponse {
  tracks: Array<{
    id: string;
    name: string;
    artists: Array<{ name: string }>;
    album: {
      name: string;
      images: Array<{ url: string }>;
    };
    duration_ms: number;
    preview_url: string | null;
  }>;
}

/**
 * GET /api/spotify/search
 * Search for tracks
 */
router.get(
  '/',
  authMiddleware,
  async (req: AuthRequest<{}, SearchTracksResponse, {}, SearchTracksQuery>, res: Response<SearchTracksResponse>) => {
    try {
      const { q, limit } = req.query;
      const userId = req.user!.id;

      if (!q || q.length < 2) {
        res.status(400).json({ error: 'Search query must be at least 2 characters' } as any);
        return;
      }

      const limitNum = limit ? parseInt(limit, 10) : 20;
      const tracks = await searchTracks(userId, q, limitNum);

      res.json({ tracks });
    } catch (error: any) {
      console.error('Error searching tracks:', error);
      res.status(500).json({ error: error.message || 'Failed to search tracks' } as any);
    }
  }
);

export default router;
