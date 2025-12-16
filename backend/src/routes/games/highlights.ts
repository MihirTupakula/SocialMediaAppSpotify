import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import { GameHighlightCard, TrackSummary } from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';
import { getReactionsSummary } from '../../services/reactions';

const router = Router();

/**
 * Helper to convert DB track to TrackSummary
 */
function trackToSummary(track: any): TrackSummary {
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
  };
}

/**
 * GET /api/explore/game-highlights
 * Get game highlights (most missed, most guessed tracks)
 */
router.get('/', authMiddleware, async (req: AuthRequest, res: Response<{ card: GameHighlightCard }>) => {
  try {
    const userId = req.user!.id;

    // Get game results
    // Note: If game_results doesn't have track_id, this will need to be updated
    // to join with games table or another source
    const { data: gameResults } = await supabaseAdmin
      .from('game_results')
      .select('*')
      .limit(1000);

    if (!gameResults || gameResults.length === 0) {
      // Return empty card if no game results
      res.json({
        card: {
          id: 'game-highlight-empty',
          type: 'GAME_HIGHLIGHT',
          createdAt: new Date().toISOString(),
          title: 'Daily Game Highlights',
        } as GameHighlightCard,
      });
      return;
    }

    // Count missed and guessed tracks
    // Note: This assumes game_results has a track_id field
    // If the schema uses game_id instead, you'll need to join with games table
    const missedCounts = new Map<number, number>();
    const guessedCounts = new Map<number, number>();

    for (const result of gameResults) {
      // Try track_id first, fallback to game_id if needed
      const trackId = (result as any).track_id || (result as any).game_id;
      if (trackId) {
        if (result.was_correct === false) {
          const count = missedCounts.get(trackId) || 0;
          missedCounts.set(trackId, count + 1);
        } else if (result.was_correct === true) {
          const count = guessedCounts.get(trackId) || 0;
          guessedCounts.set(trackId, count + 1);
        }
      }
    }

    // Find most missed track
    let mostMissedTrackId: number | null = null;
    let mostMissedCount = 0;
    for (const [trackId, count] of missedCounts.entries()) {
      if (count > mostMissedCount) {
        mostMissedCount = count;
        mostMissedTrackId = trackId;
      }
    }

    // Find most guessed track
    let mostGuessedTrackId: number | null = null;
    let mostGuessedCount = 0;
    for (const [trackId, count] of guessedCounts.entries()) {
      if (count > mostGuessedCount) {
        mostGuessedCount = count;
        mostGuessedTrackId = trackId;
      }
    }

    let mostMissedTrack: (TrackSummary & { reactions: any }) | undefined;
    let mostGuessedTrack: (TrackSummary & { reactions: any }) | undefined;

    // Fetch most missed track
    if (mostMissedTrackId) {
      const { data: track } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .eq('id', mostMissedTrackId)
        .single();

      if (track) {
        const reactions = await getReactionsSummary('TRACK', track.id, userId);
        mostMissedTrack = {
          ...trackToSummary(track),
          reactions,
        };
      }
    }

    // Fetch most guessed track
    if (mostGuessedTrackId) {
      const { data: track } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .eq('id', mostGuessedTrackId)
        .single();

      if (track) {
        const reactions = await getReactionsSummary('TRACK', track.id, userId);
        mostGuessedTrack = {
          ...trackToSummary(track),
          reactions,
        };
      }
    }

    const card: GameHighlightCard = {
      id: 'game-highlight',
      type: 'GAME_HIGHLIGHT',
      createdAt: new Date().toISOString(),
      title: 'Daily Game Highlights',
      mostMissedTrack,
      mostGuessedTrack,
    };

    res.json({ card });
  } catch (error: any) {
    console.error('Error fetching game highlights:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch game highlights' } as any);
  }
});

export default router;

