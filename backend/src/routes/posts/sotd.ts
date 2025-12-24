import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import { supabaseAdmin } from '../../services/supabase';
import { upsertTrackFromSpotify } from '../../services/explore';

const router = Router();

interface CreateSOTDBody {
  spotifyTrackId: string;
  caption?: string;
}

interface CreateSOTDResponse {
  success: boolean;
  sotdPost?: {
    id: number;
    userId: string;
    trackId: number;
    caption: string | null;
    postDate: string;
    createdAt: string;
  };
  error?: string;
}

/**
 * POST /api/posts/sotd
 * Create a Song of the Day post
 */
router.post(
  '/',
  authMiddleware,
  async (req: AuthRequest<{}, CreateSOTDResponse, CreateSOTDBody>, res: Response<CreateSOTDResponse>) => {
    try {
      const { spotifyTrackId, caption } = req.body;
      const userId = req.user!.id;

      // Validate required fields
      if (!spotifyTrackId) {
        res.status(400).json({ success: false, error: 'spotifyTrackId is required' });
        return;
      }

      // Validate caption length (max 100 chars per PRD)
      if (caption && caption.length > 100) {
        res.status(400).json({ 
          success: false, 
          error: 'Caption must be 100 characters or less' 
        });
        return;
      }

      // Get today's date
      const today = new Date().toISOString().split('T')[0];

      // Check if user already posted SOTD today
      const { data: existingSOTD, error: checkError } = await supabaseAdmin
        .from('sotd_posts')
        .select('id')
        .eq('user_id', userId)
        .eq('post_date', today)
        .maybeSingle();

      if (checkError) {
        console.error('Error checking existing SOTD:', checkError);
        res.status(500).json({ 
          success: false, 
          error: 'Failed to check existing SOTD post' 
        });
        return;
      }

      if (existingSOTD) {
        res.status(409).json({ 
          success: false, 
          error: 'You have already posted a Song of the Day today' 
        });
        return;
      }

      // Upsert track metadata (fetch from Spotify if not in DB)
      let track;
      try {
        track = await upsertTrackFromSpotify(spotifyTrackId, userId);
      } catch (error: any) {
        console.error('Error fetching track from Spotify:', error);
        res.status(500).json({ 
          success: false, 
          error: 'Failed to fetch track metadata from Spotify' 
        });
        return;
      }

      // Create SOTD post
      const { data: sotdPost, error: insertError } = await supabaseAdmin
        .from('sotd_posts')
        .insert({
          user_id: userId,
          track_id: track.id,
          caption: caption || null,
          post_date: today,
        })
        .select()
        .single();

      if (insertError) {
        console.error('Error creating SOTD post:', insertError);
        res.status(500).json({ 
          success: false, 
          error: 'Failed to create SOTD post' 
        });
        return;
      }

      res.json({
        success: true,
        sotdPost: {
          id: sotdPost.id,
          userId: sotdPost.user_id,
          trackId: sotdPost.track_id,
          caption: sotdPost.caption,
          postDate: sotdPost.post_date,
          createdAt: sotdPost.created_at,
        },
      });
    } catch (error: any) {
      console.error('Error in POST /api/posts/sotd:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message || 'Failed to create SOTD post' 
      });
    }
  }
);

/**
 * GET /api/posts/sotd/today
 * Get current user's SOTD for today (if exists)
 */
router.get(
  '/today',
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const today = new Date().toISOString().split('T')[0];

      const { data: sotdPost, error } = await supabaseAdmin
        .from('sotd_posts')
        .select('*, tracks(*)')
        .eq('user_id', userId)
        .eq('post_date', today)
        .maybeSingle();

      if (error) {
        console.error('Error fetching today\'s SOTD:', error);
        res.status(500).json({ error: 'Failed to fetch SOTD' });
        return;
      }

      if (!sotdPost) {
        res.json({ sotdPost: null });
        return;
      }

      res.json({
        sotdPost: {
          id: sotdPost.id,
          userId: sotdPost.user_id,
          caption: sotdPost.caption,
          postDate: sotdPost.post_date,
          createdAt: sotdPost.created_at,
          track: sotdPost.tracks,
        },
      });
    } catch (error: any) {
      console.error('Error in GET /api/posts/sotd/today:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch SOTD' });
    }
  }
);

/**
 * DELETE /api/posts/sotd/:id
 * Delete an SOTD post (only by the author)
 */
router.delete(
  '/:id',
  authMiddleware,
  async (req: AuthRequest<{ id: string }>, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      const sotdId = parseInt(id, 10);
      if (isNaN(sotdId)) {
        res.status(400).json({ error: 'Invalid SOTD post ID' });
        return;
      }

      // Verify ownership
      const { data: sotdPost, error: fetchError } = await supabaseAdmin
        .from('sotd_posts')
        .select('user_id')
        .eq('id', sotdId)
        .single();

      if (fetchError || !sotdPost) {
        res.status(404).json({ error: 'SOTD post not found' });
        return;
      }

      if (sotdPost.user_id !== userId) {
        res.status(403).json({ error: 'You can only delete your own SOTD posts' });
        return;
      }

      // Delete the post
      const { error: deleteError } = await supabaseAdmin
        .from('sotd_posts')
        .delete()
        .eq('id', sotdId);

      if (deleteError) {
        console.error('Error deleting SOTD post:', deleteError);
        res.status(500).json({ error: 'Failed to delete SOTD post' });
        return;
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error in DELETE /api/posts/sotd/:id:', error);
      res.status(500).json({ error: error.message || 'Failed to delete SOTD post' });
    }
  }
);

export default router;
