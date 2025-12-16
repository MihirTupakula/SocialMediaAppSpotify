import { Router, Request, Response } from 'express';
import { getOrCreateUserProfile, hasSpotifyAccount } from '../../services/supabase';
import { issueJwt } from '../../services/users';
import { supabaseAdmin } from '../../services/supabase';

const router = Router();

interface CreateSessionBody {
  supabaseUserId: string;
  displayName?: string;
  avatarUrl?: string;
  username?: string;
}

/**
 * POST /api/auth/session
 * Frontend calls this after Supabase Auth to get app JWT
 */
router.post('/session', async (req: Request, res: Response) => {
  try {
    const body: CreateSessionBody = req.body;

    if (!body.supabaseUserId) {
      res.status(400).json({ error: 'supabaseUserId is required' });
      return;
    }

    // Verify user exists in auth.users
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(
      body.supabaseUserId
    );

    if (authError) {
      console.error('Error fetching user from Supabase:', authError);
      res.status(401).json({ error: `User verification failed: ${authError.message}` });
      return;
    }

    if (!authUser) {
      console.error('User not found in auth.users:', body.supabaseUserId);
      res.status(401).json({ error: 'User not found in auth.users' });
      return;
    }

    // Upsert user profile
    await getOrCreateUserProfile(body.supabaseUserId, {
      displayName: body.displayName,
      avatarUrl: body.avatarUrl,
      username: body.username,
    });

    // Check if Spotify account is linked
    const hasSpotify = await hasSpotifyAccount(body.supabaseUserId);

    // Issue app JWT
    const token = issueJwt(body.supabaseUserId);

    res.json({
      token,
      hasSpotify,
    });
  } catch (error: any) {
    console.error('Session creation error:', error);
    res.status(500).json({ error: error.message || 'Failed to create session' });
  }
});

export default router;

