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
      
      // Handle specific error cases
      if (error.message?.includes('No Spotify account linked') || 
          error.message?.includes('connect your Spotify account')) {
        res.status(401).json({ 
          error: error.message || 'Please connect your Spotify account to search for tracks' 
        } as any);
        return;
      }
      
      // Handle Spotify API 401 errors
      if (error.response?.status === 401 || error.message?.includes('authentication failed')) {
        res.status(401).json({ 
          error: 'Spotify authentication failed. Please reconnect your Spotify account.' 
        } as any);
        return;
      }
      
      // Generic error
      res.status(500).json({ error: error.message || 'Failed to search tracks' } as any);
    }
  }
);

export default router;
