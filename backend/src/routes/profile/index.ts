import { Router, Response, NextFunction } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import { verifyJwt } from '../../services/users';
import {
  getUserProfile,
  getUserProfileByUsername,
  updateUserProfile,
  syncSpotifyProfilePicture,
  updateProfileAvatar,
  getUserFriends,
  ProfileUpdateData,
} from '../../services/profile';
import { uploadToStorage } from '../../services/storage';
import { supabaseAdmin } from '../../services/supabase';

const router = Router();

const log = (event: string, data?: any) => {
  console.log(`[profile-route] ${event}`, data ? JSON.stringify(data) : '');
};

// ============================================================================
// Optional Auth Middleware (for public profiles)
// ============================================================================

function optionalAuthMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = verifyJwt(token);

      if (payload) {
        req.user = { id: payload.userId };
      }
    }

    next();
  } catch {
    // If auth fails, continue without user (for public profiles)
    next();
  }
}

// ============================================================================
// Get Current User's Profile
// ============================================================================

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.id;

    log('GET_MY_PROFILE', { userId });

    const profile = await getUserProfile(userId, userId);

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json({ profile });
  } catch (error: any) {
    log('GET_MY_PROFILE_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ============================================================================
// Get User Profile by ID
// ============================================================================

router.get('/user/:userId', optionalAuthMiddleware, async (req, res) => {
  try {
    const { userId: targetUserId } = req.params;
    const viewerUserId = req.user?.id || null;

    log('GET_USER_PROFILE', { targetUserId, viewerUserId });

    const profile = await getUserProfile(targetUserId, viewerUserId);

    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Record profile view (if not self)
    if (viewerUserId && viewerUserId !== targetUserId) {
      recordProfileView(targetUserId, viewerUserId).catch(() => {});
    }

    res.json({ profile });
  } catch (error: any) {
    log('GET_USER_PROFILE_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ============================================================================
// Get User Profile by Username
// ============================================================================

router.get('/username/:username', optionalAuthMiddleware, async (req, res) => {
  try {
    const { username } = req.params;
    const viewerUserId = req.user?.id || null;

    log('GET_PROFILE_BY_USERNAME', { username, viewerUserId });

    const profile = await getUserProfileByUsername(username, viewerUserId);

    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Record profile view (if not self)
    if (viewerUserId && viewerUserId !== profile.id) {
      recordProfileView(profile.id, viewerUserId).catch(() => {});
    }

    res.json({ profile });
  } catch (error: any) {
    log('GET_PROFILE_BY_USERNAME_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ============================================================================
// Update Profile
// ============================================================================

router.patch('/me', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.id;
    const updateData: ProfileUpdateData = {};

    // Validate and extract fields
    if (req.body.displayName !== undefined) {
      const displayName = req.body.displayName?.trim();
      if (displayName && displayName.length > 50) {
        return res.status(400).json({ error: 'Display name too long (max 50 chars)' });
      }
      updateData.displayName = displayName || null;
    }

    if (req.body.bio !== undefined) {
      const bio = req.body.bio?.trim();
      if (bio && bio.length > 500) {
        return res.status(400).json({ error: 'Bio too long (max 500 chars)' });
      }
      updateData.bio = bio || null;
    }

    if (req.body.profileVisibility !== undefined) {
      if (!['public', 'friends', 'private'].includes(req.body.profileVisibility)) {
        return res.status(400).json({ error: 'Invalid profile visibility' });
      }
      updateData.profileVisibility = req.body.profileVisibility;
    }

    if (req.body.showListeningStats !== undefined) {
      updateData.showListeningStats = !!req.body.showListeningStats;
    }

    log('UPDATE_PROFILE', { userId, fields: Object.keys(updateData) });

    await updateUserProfile(userId, updateData);

    // Return updated profile
    const profile = await getUserProfile(userId, userId);

    res.json({ profile });
  } catch (error: any) {
    log('UPDATE_PROFILE_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ============================================================================
// Sync Spotify Profile Picture
// ============================================================================

router.post('/me/avatar/sync-spotify', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.id;

    log('SYNC_SPOTIFY_AVATAR', { userId });

    const avatarUrl = await syncSpotifyProfilePicture(userId);

    if (!avatarUrl) {
      return res.status(400).json({ error: 'No Spotify profile picture found' });
    }

    res.json({ avatarUrl });
  } catch (error: any) {
    log('SYNC_SPOTIFY_AVATAR_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to sync Spotify profile picture' });
  }
});

// ============================================================================
// Upload Custom Avatar (Base64)
// ============================================================================

router.post('/me/avatar/upload', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { imageData, mimeType } = req.body;

    if (!imageData) {
      return res.status(400).json({ error: 'No image data provided' });
    }

    // Validate mime type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const contentType = mimeType || 'image/jpeg';
    
    if (!allowedTypes.includes(contentType)) {
      return res.status(400).json({ error: 'Invalid file type. Use JPEG, PNG, or WebP.' });
    }

    log('UPLOAD_AVATAR', { userId, contentType });

    // Convert base64 to buffer
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // Validate file size (5MB limit)
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'File too large (max 5MB)' });
    }

    // Upload to storage
    const extension = contentType.split('/')[1];
    const fileName = `avatars/${userId}/${Date.now()}.${extension}`;
    const avatarUrl = await uploadToStorage(fileName, buffer, contentType);

    // Update profile
    await updateProfileAvatar(userId, avatarUrl);

    res.json({ avatarUrl });
  } catch (error: any) {
    log('UPLOAD_AVATAR_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to upload avatar' });
  }
});

// ============================================================================
// Get User's Friends
// ============================================================================

router.get('/user/:userId/friends', optionalAuthMiddleware, async (req, res) => {
  try {
    const { userId: targetUserId } = req.params;
    const viewerUserId = req.user?.id || null;

    log('GET_USER_FRIENDS', { targetUserId, viewerUserId });

    // Check if viewer can see this user's friends
    const profile = await getUserProfile(targetUserId, viewerUserId);

    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Only allow viewing friends if profile is visible
    if (!profile.relationship?.isSelf && profile.profileVisibility === 'private') {
      return res.status(403).json({ error: 'This profile is private' });
    }

    if (
      !profile.relationship?.isSelf &&
      profile.profileVisibility === 'friends' &&
      !profile.relationship?.isFriend
    ) {
      return res.status(403).json({ error: 'Only friends can view this' });
    }

    const friends = await getUserFriends(targetUserId);

    res.json({ friends });
  } catch (error: any) {
    log('GET_USER_FRIENDS_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
});

// ============================================================================
// Refresh Music Stats
// ============================================================================

router.post('/me/stats/refresh', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.id;

    log('REFRESH_STATS', { userId });

    // Clear cache to force refresh
    await supabaseAdmin
      .from('users')
      .update({
        music_stats_updated_at: null,
      })
      .eq('id', userId);

    // Fetch fresh profile (will trigger stats refresh)
    const profile = await getUserProfile(userId, userId);

    res.json({ profile });
  } catch (error: any) {
    log('REFRESH_STATS_ERROR', { error: error?.message });
    res.status(500).json({ error: 'Failed to refresh stats' });
  }
});

// ============================================================================
// Helpers
// ============================================================================

async function recordProfileView(
  profileUserId: string,
  viewerUserId: string
): Promise<void> {
  try {
    await supabaseAdmin.from('profile_views').insert({
      profile_user_id: profileUserId,
      viewer_user_id: viewerUserId,
    });
  } catch {
    // Ignore errors - this is non-critical
  }
}

export default router;

