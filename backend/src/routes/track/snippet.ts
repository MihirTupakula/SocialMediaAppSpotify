import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import { GetTrackSnippetResponse, TrackSummary } from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';
import { getTrackMetadata } from '../../services/spotify-encrypted';
import { upsertTrackFromSpotify } from '../../services/explore';

const router = Router();

/**
 * GET /api/track/snippet/:trackId
 * Get track snippet information
 */
router.get(
  '/:trackId',
  authMiddleware,
  async (req: AuthRequest<{ trackId: string }>, res: Response<GetTrackSnippetResponse>) => {
    try {
    const { trackId } = req.params;
      const userId = req.user!.id;

      const trackIdNum = parseInt(trackId, 10);
      if (isNaN(trackIdNum)) {
        res.status(400).json({ error: 'trackId must be a number' } as any);
        return;
      }

      // Find track in database
      const { data: track, error: trackError } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .eq('id', trackIdNum)
        .single();

      if (trackError || !track) {
        res.status(404).json({ error: 'Track not found' } as any);
        return;
      }

      // If no preview_url, optionally refresh from Spotify
      if (!track.preview_url && track.spotify_track_id) {
        try {
          const spotifyTrack = await getTrackMetadata(userId, track.spotify_track_id);
          
          // Update track in DB
          await supabaseAdmin
            .from('tracks')
            .update({
              preview_url: spotifyTrack.preview_url,
            })
            .eq('id', trackIdNum);

          track.preview_url = spotifyTrack.preview_url;
        } catch (error) {
          console.error('Failed to refresh track from Spotify:', error);
          // Continue with existing data
        }
      }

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

      res.json({ track: trackSummary });
    } catch (error: any) {
      console.error('Error fetching track snippet:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch track snippet' } as any);
    }
  }
);

export default router;
