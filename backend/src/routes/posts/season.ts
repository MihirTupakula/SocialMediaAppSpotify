import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  CreateSeasonBody,
  CreateSeasonResponse,
  SeasonCard,
  UserSummary,
  TrackSummary,
} from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';
import { upsertTrackFromSpotify } from '../../services/explore';
import { getReactionsSummary } from '../../services/reactions';
import { getUserProfile } from '../../services/supabase';

const router = Router();

/**
 * POST /api/posts/season
 * Create a Season bundle post
 */
router.post(
  '/',
  authMiddleware,
  async (req: AuthRequest<{}, CreateSeasonResponse, CreateSeasonBody>, res: Response<CreateSeasonResponse>) => {
    try {
    const { spotifyTrackIds, title } = req.body;
      const userId = req.user!.id;

      if (!spotifyTrackIds || !Array.isArray(spotifyTrackIds) || spotifyTrackIds.length < 3 || spotifyTrackIds.length > 5) {
        res.status(400).json({ error: 'spotifyTrackIds must be an array of 3-5 track IDs' } as any);
        return;
      }

      // Upsert all tracks
      const trackIds: number[] = [];
      for (const spotifyTrackId of spotifyTrackIds) {
        const trackId = await upsertTrackFromSpotify(spotifyTrackId, userId);
        trackIds.push(trackId);
      }

      // Get all track data
      const { data: tracks } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .in('id', trackIds)
        .order('created_at', { ascending: false });

      if (!tracks || tracks.length !== trackIds.length) {
        res.status(500).json({ error: 'Failed to fetch tracks' } as any);
        return;
      }

      // Insert post
      const { data: post, error: postError } = await supabaseAdmin
        .from('posts')
        .insert({
          user_id: userId,
          type: 'SEASON',
          payload: {
            spotifyTrackIds,
            title: title || null,
          },
        })
        .select()
        .single();

      if (postError || !post) {
        res.status(500).json({ error: `Failed to create post: ${postError?.message}` } as any);
        return;
      }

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

      const trackSummaries: TrackSummary[] = tracks.map((track) => ({
        id: track.id,
        spotifyTrackId: track.spotify_track_id,
        name: track.name,
        artistName: track.artist_name,
        albumName: track.album_name,
        albumArtUrl: track.album_art_url,
        durationMs: track.duration_ms,
        previewUrl: track.preview_url,
        highlightStartMs: track.highlight_start_ms,
      }));

      const reactions = await getReactionsSummary('POST', post.id, userId);

      const seasonCard: SeasonCard = {
        id: `season-${post.id}`,
      type: 'SEASON',
        createdAt: post.created_at,
        postId: post.id,
        author,
      title: title || null,
        tracks: trackSummaries,
        reactions,
    };

      res.json({ postId: post.id, post: seasonCard });
    } catch (error: any) {
      console.error('Error creating Season post:', error);
      res.status(500).json({ error: error.message || 'Failed to create Season post' } as any);
    }
  }
);

export default router;
