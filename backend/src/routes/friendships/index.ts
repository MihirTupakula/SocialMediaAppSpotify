import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../services/supabase';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';

const router = Router();

/**
 * POST /api/friendships/request
 * Send a friend request
 */
router.post('/request', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { friendId } = req.body;

    if (!friendId) {
      res.status(400).json({ error: 'friendId is required' });
      return;
    }

    if (userId === friendId) {
      res.status(400).json({ error: 'Cannot send friend request to yourself' });
      return;
    }

    // Check if friendship already exists
    const { data: existing } = await supabaseAdmin
      .from('friendships')
      .select('*')
      .or(`and(user_id.eq.${userId},friend_user_id.eq.${friendId}),and(user_id.eq.${friendId},friend_user_id.eq.${userId})`)
      .single();

    if (existing) {
      if (existing.status === 'accepted') {
        res.status(400).json({ error: 'Already friends' });
        return;
      }
      if (existing.status === 'pending' && existing.user_id === userId) {
        res.status(400).json({ error: 'Friend request already sent' });
        return;
      }
      if (existing.status === 'blocked') {
        res.status(403).json({ error: 'Cannot send request to blocked user' });
        return;
      }
    }

    // Create or update friendship
    const { data, error } = await supabaseAdmin
      .from('friendships')
      .upsert({
        user_id: userId,
        friend_user_id: friendId,
        status: 'pending',
      }, {
        onConflict: 'user_id,friend_user_id',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating friend request:', error);
      res.status(500).json({ error: 'Failed to send friend request' });
      return;
    }

    res.json({ success: true, friendship: data });
  } catch (error: any) {
    console.error('Friend request error:', error);
    res.status(500).json({ error: error.message || 'Failed to send friend request' });
  }
});

/**
 * POST /api/friendships/accept
 * Accept a friend request
 */
router.post('/accept', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { friendId } = req.body;

    if (!friendId) {
      res.status(400).json({ error: 'friendId is required' });
      return;
    }

    // Find the friendship (could be in either direction)
    const { data: friendship, error: findError } = await supabaseAdmin
      .from('friendships')
      .select('*')
      .or(`and(user_id.eq.${friendId},friend_user_id.eq.${userId})`)
      .eq('status', 'pending')
      .single();

    if (findError || !friendship) {
      res.status(404).json({ error: 'Friend request not found' });
      return;
    }

    // Update to accepted
    const { data, error } = await supabaseAdmin
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendship.id)
      .select()
      .single();

    if (error) {
      console.error('Error accepting friend request:', error);
      res.status(500).json({ error: 'Failed to accept friend request' });
      return;
    }

    res.json({ success: true, friendship: data });
  } catch (error: any) {
    console.error('Accept friend request error:', error);
    res.status(500).json({ error: error.message || 'Failed to accept friend request' });
  }
});

/**
 * POST /api/friendships/decline
 * Decline or remove a friend request
 */
router.post('/decline', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { friendId } = req.body;

    if (!friendId) {
      res.status(400).json({ error: 'friendId is required' });
      return;
    }

    // Delete the friendship
    const { error } = await supabaseAdmin
      .from('friendships')
      .delete()
      .or(`and(user_id.eq.${userId},friend_user_id.eq.${friendId}),and(user_id.eq.${friendId},friend_user_id.eq.${userId})`);

    if (error) {
      console.error('Error declining friend request:', error);
      res.status(500).json({ error: 'Failed to decline friend request' });
      return;
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Decline friend request error:', error);
    res.status(500).json({ error: error.message || 'Failed to decline friend request' });
  }
});

/**
 * GET /api/friendships/list
 * Get user's friends and pending requests
 */
router.get('/list', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    // Get all friendships where user is involved
    const { data: friendships, error } = await supabaseAdmin
      .from('friendships')
      .select(`
        id,
        user_id,
        friend_user_id,
        status,
        created_at,
        user:user_id!inner(id, username, avatar_url),
        friend:friend_user_id!inner(id, username, avatar_url)
      `)
      .or(`user_id.eq.${userId},friend_user_id.eq.${userId}`);

    if (error) {
      console.error('Error fetching friendships:', error);
      res.status(500).json({ error: 'Failed to fetch friendships' });
      return;
    }

    // Separate into different categories
    const friends: any[] = [];
    const pendingSent: any[] = [];
    const pendingReceived: any[] = [];

    friendships?.forEach((f: any) => {
      const isUser = f.user_id === userId;
      const otherUser = isUser ? f.friend : f.user;

      if (f.status === 'accepted') {
        friends.push({
          id: f.id,
          friend: otherUser,
          created_at: f.created_at,
        });
      } else if (f.status === 'pending') {
        if (isUser) {
          pendingSent.push({
            id: f.id,
            friend: otherUser,
            created_at: f.created_at,
          });
        } else {
          pendingReceived.push({
            id: f.id,
            friend: otherUser,
            created_at: f.created_at,
          });
        }
      }
    });

    res.json({
      friends,
      pendingSent,
      pendingReceived,
    });
  } catch (error: any) {
    console.error('List friendships error:', error);
    res.status(500).json({ error: error.message || 'Failed to list friendships' });
  }
});

export default router;

