import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  CreateSOTDBody,
  CreateSOTDResponse,
  SOTDCard,
  UserSummary,
  TrackSummary,
} from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';
import { upsertTrackFromSpotify } from '../../services/explore';
import { getReactionsSummary } from '../../services/reactions';
import { getUserProfile } from '../../services/supabase';

const router = Router();

/**
 * POST /api/posts/sotd
 * Create a Song of the Day post
 */
router.post(
  '/',
  authMiddleware,
  async (req: AuthRequest<{}, CreateSOTDResponse, CreateSOTDBody>, res: Response<CreateSOTDResponse>) => {
    try {
      console.log('📝 Creating SOTD post...');
      const { spotifyTrackId, caption, tag } = req.body;
      const userId = req.user!.id;

      console.log('  userId:', userId);
      console.log('  spotifyTrackId:', spotifyTrackId);
      console.log('  caption:', caption);
      console.log('  tag:', tag);

      if (!spotifyTrackId) {
        res.status(400).json({ error: 'spotifyTrackId is required' } as any);
        return;
      }

      // Ensure track is cached
      const trackId = await upsertTrackFromSpotify(spotifyTrackId, userId);

      // Get track data
      const { data: track } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .eq('id', trackId)
        .single();

      if (!track) {
        res.status(500).json({ error: 'Failed to fetch track' } as any);
        return;
      }

      // Insert post
      const { data: post, error: postError } = await supabaseAdmin
        .from('posts')
        .insert({
          user_id: userId,
          type: 'SOTD',
          payload: {
            spotifyTrackId,
            caption: caption || null,
            tag: tag || null,
          },
        })
        .select()
        .single();

      if (postError || !post) {
        console.error('❌ Failed to create post:', postError);
        res.status(500).json({ error: `Failed to create post: ${postError?.message}` } as any);
        return;
      }

      console.log('✅ Post created successfully, ID:', post.id);

      // Get author profile
      const authorProfile = await getUserProfile(userId);
      if (!authorProfile) {
        res.status(500).json({ error: 'User profile not found' } as any);
        return;
      }

      const author: UserSummary = {
        id: authorProfile.id,
        displayName: authorProfile.display_name,
        username: authorProfile.username,
        avatarUrl: authorProfile.avatar_url,
      };

      const trackSummary: TrackSummary = {
        id: track.id,
        spotifyTrackId: track.spotify_track_id,
        name: track.name,
        artistName: track.artist_name,
        albumName: track.album_name,
        albumArtUrl: track.album_art_url,
        durationMs: track.duration_ms,
        previewUrl: track.preview_url,
        highlightStartMs: track.highlight_start_ms,
      };

      const reactions = await getReactionsSummary('POST', post.id, userId);

      const sotdCard: SOTDCard = {
        id: `sotd-${post.id}`,
        type: 'SOTD',
        createdAt: post.created_at,
        postId: post.id,
        author,
        track: trackSummary,
        caption: caption || null,
        tag: tag || null,
        reactions,
        commentCount: 0, // New posts have 0 comments
      };

      res.json({ postId: post.id, post: sotdCard });
    } catch (error: any) {
      console.error('Error creating SOTD post:', error);
      res.status(500).json({ error: error.message || 'Failed to create SOTD post' } as any);
    }
  }
);

export default router;
