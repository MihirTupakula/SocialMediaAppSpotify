import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  GetExploreStoriesResponse,
  FriendStory,
  UserSummary,
  StoryTrack,
  TrackSummary,
} from '@shared/types/api';
import { getFriendIds, getUserProfile } from '../../services/supabase';
import { supabaseAdmin } from '../../services/supabase';
import { recordRecentPlaysForUser } from '../../services/explore';

const router = Router();

/**
 * GET /api/explore/stories
 * Returns friend stories with listening history
 */
router.get('/', authMiddleware, async (req: AuthRequest, res: Response<GetExploreStoriesResponse>) => {
  try {
    const userId = req.user!.id;

    // Sync recent plays for current user (Option B from requirements)
    try {
      await recordRecentPlaysForUser(userId);
    } catch (error) {
      console.error('Failed to sync recent plays:', error);
      // Continue anyway
    }

    // Get friend IDs
    const friendIds = await getFriendIds(userId);

    const stories: FriendStory[] = [];

    for (const friendId of friendIds) {
      // Get friend profile
      const friendProfile = await getUserProfile(friendId);
      if (!friendProfile) continue;

  const friend: UserSummary = {
        id: friendProfile.id,
        displayName: friendProfile.display_name,
        username: friendProfile.username,
        avatarUrl: friendProfile.avatar_url,
  };

      // Get latest snapshot
      const { data: latestSnapshot } = await supabaseAdmin
        .from('now_playing_snapshots')
        .select('*, tracks(*)')
        .eq('user_id', friendId)
        .order('played_at', { ascending: false })
        .limit(1)
        .single();

      // Determine isListeningNow (played_at within last 5 minutes)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const isListeningNow = latestSnapshot
        ? new Date(latestSnapshot.played_at) > new Date(fiveMinutesAgo)
        : false;

      // Get current track if listening now
      let currentTrack: StoryTrack | null = null;
      if (latestSnapshot && latestSnapshot.tracks) {
        const track = latestSnapshot.tracks as any;
        currentTrack = {
          id: track.id,
          spotifyTrackId: track.spotify_track_id,
          name: track.name,
          artistName: track.artist_name,
          albumName: track.album_name,
          albumArtUrl: track.album_art_url,
          durationMs: track.duration_ms,
          previewUrl: track.preview_url,
          highlightStartMs: track.highlight_start_ms,
          playedAt: latestSnapshot.played_at,
        };
      }

      // Get last 3 snapshots for recent tracks
      const { data: recentSnapshots } = await supabaseAdmin
        .from('now_playing_snapshots')
        .select('*, tracks(*)')
        .eq('user_id', friendId)
        .order('played_at', { ascending: false })
        .limit(3);

      const recentTracks: StoryTrack[] = (recentSnapshots || [])
        .map((snapshot: any) => {
          const track = snapshot.tracks;
  return {
            id: track.id,
            spotifyTrackId: track.spotify_track_id,
            name: track.name,
            artistName: track.artist_name,
            albumName: track.album_name,
            albumArtUrl: track.album_art_url,
            durationMs: track.duration_ms,
            previewUrl: track.preview_url,
            highlightStartMs: track.highlight_start_ms,
            playedAt: snapshot.played_at,
          };
        })
        .filter((t: StoryTrack) => t.spotifyTrackId); // Filter out invalid tracks

      stories.push({
    friend,
        isListeningNow,
    currentTrack,
    recentTracks,
      });
}

    // Sort: isListeningNow first, then by latest played_at
    stories.sort((a, b) => {
      if (a.isListeningNow && !b.isListeningNow) return -1;
      if (!a.isListeningNow && b.isListeningNow) return 1;
      
      const aTime = a.currentTrack?.playedAt || a.recentTracks[0]?.playedAt || '';
      const bTime = b.currentTrack?.playedAt || b.recentTracks[0]?.playedAt || '';
      return new Date(bTime).getTime() - new Date(aTime).getTime();
    });

  res.json({ stories });
  } catch (error: any) {
    console.error('Error fetching stories:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch stories' });
  }
});

export default router;
