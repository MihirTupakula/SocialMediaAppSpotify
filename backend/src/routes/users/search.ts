import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../services/supabase';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';

const router = Router();

/**
 * GET /api/users/search
 * Search users by username
 */
router.get('/search', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const query = req.query.q as string;
    const limit = parseInt(req.query.limit as string) || 20;

    if (!query || query.length < 2) {
      res.status(400).json({ error: 'Search query must be at least 2 characters' });
      return;
    }

    const userId = req.user!.id;

    // Search users by username (case-insensitive)
    const { data: users, error } = await supabaseAdmin
      .from('users')
      .select('id, username, avatar_url, email')
      .ilike('username', `%${query}%`)
      .neq('id', userId) // Exclude self
      .not('username', 'is', null)
      .limit(limit);

    if (error) {
      console.error('Error searching users:', error);
      res.status(500).json({ error: 'Failed to search users' });
      return;
    }

    res.json({ users: users || [] });
  } catch (error: any) {
    console.error('User search error:', error);
    res.status(500).json({ error: error.message || 'Failed to search users' });
  }
});

export default router;

