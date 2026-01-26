import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  GetExploreFeedResponse,
  ExploreCard,
  SOTDCard,
  SeasonCard,
  TrendingCard,
  BreakingOutCard,
  GameHighlightCard,
  UserSummary,
  TrackSummary,
} from '@shared/types/api';
import { getFriendIds, getUserProfile } from '../../services/supabase';
import { supabaseAdmin } from '../../services/supabase';
import { recordRecentPlaysForUser } from '../../services/explore';
import { getReactionsSummary } from '../../services/reactions';

const router = Router();

/**
 * Helper to convert DB track to TrackSummary
 * Prioritizes iTunes preview URL over legacy Deezer preview
 */
function trackToSummary(track: any): TrackSummary {
  return {
    id: track.id,
    spotifyTrackId: track.spotify_track_id || null,
    name: track.name,
    artistName: track.artist_name,
    albumName: track.album_name,
    // Prefer iTunes artwork, fallback to existing
    albumArtUrl: track.itunes_artwork_url || track.album_art_url,
    durationMs: track.duration_ms,
    // Primary preview URL: iTunes > Deezer (legacy)
    previewUrl: track.itunes_preview_url || track.preview_url,
    highlightStartMs: track.highlight_start_ms,
    // iTunes-specific fields
    itunesTrackId: track.itunes_track_id || null,
    itunesPreviewUrl: track.itunes_preview_url || null,
    itunesArtworkUrl: track.itunes_artwork_url || null,
  };
}

/**
 * GET /api/explore/feed
 * Returns feed cards (SOTD, Season, Trending, Breaking Out, Game Highlight)
 */
router.get('/', authMiddleware, async (req: AuthRequest, res: Response<GetExploreFeedResponse>) => {
  try {
    const userId = req.user!.id;
    const filter = (req.query.filter as string) || 'global'; // Default to global

    // Sync recent plays for current user
    try {
      await recordRecentPlaysForUser(userId);
    } catch (error) {
      console.error('Failed to sync recent plays:', error);
    }

    // Get friend IDs (including self) - only needed for friends filter
    const friendIds = filter === 'friends' ? await getFriendIds(userId) : [];
    const allUserIds = filter === 'friends' ? [userId, ...friendIds] : [];

    const cards: ExploreCard[] = [];

    // 1. SOTD Posts (last 48h)
    const now = new Date().toISOString();
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

    console.log(`🔍 Fetching SOTD posts (filter: ${filter})`);
    if (filter === 'friends') {
      console.log('  For userIds:', allUserIds);
    } else {
      console.log('  For ALL users (global feed)');
    }
    console.log('  Time range: from', twoDaysAgo, 'to', now);

    // Build query based on filter
    let query = supabaseAdmin
      .from('posts')
      .select('*, users(*)')
      .eq('type', 'SOTD')
      .gte('created_at', twoDaysAgo)
      .order('created_at', { ascending: false })
      .limit(10);

    // Only filter by user_id if friends mode
    if (filter === 'friends') {
      query = query.in('user_id', allUserIds);
    }

    const { data: sotdPosts } = await query;

    console.log('  Found', sotdPosts?.length || 0, 'SOTD posts');

    for (const post of sotdPosts || []) {
      console.log('  Processing post ID:', post.id);
      const author = post.users as any;
      const payload = post.payload as any;
      const itunesTrackId = payload.itunesTrackId;
      const spotifyTrackId = payload.spotifyTrackId;

      console.log('    itunesTrackId:', itunesTrackId);
      console.log('    spotifyTrackId:', spotifyTrackId);
      console.log('    author:', author?.username);

      if (!itunesTrackId && !spotifyTrackId) {
        console.log('    ❌ Skipped: No track ID');
        continue;
      }

      // Fetch track - try iTunes ID first, then Spotify ID
      let track: any = null;
      if (itunesTrackId) {
        const { data } = await supabaseAdmin
          .from('tracks')
          .select('*')
          .eq('itunes_track_id', itunesTrackId)
          .single();
        track = data;
      }
      if (!track && spotifyTrackId) {
        const { data } = await supabaseAdmin
          .from('tracks')
          .select('*')
          .eq('spotify_track_id', spotifyTrackId)
          .single();
        track = data;
      }

      console.log('    track found:', !!track);

      if (!track) {
        console.log('    ❌ Skipped: Track not found in database');
        continue;
      }

      const authorSummary: UserSummary = {
        id: author.id,
        displayName: author.display_name,
        username: author.username,
        avatarUrl: author.avatar_url,
      };

      const reactions = await getReactionsSummary('POST', post.id, userId);

      // Get comment count
      const { count: commentCount } = await supabaseAdmin
        .from('comments')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', post.id);

      const sotdCard = {
        id: `sotd-${post.id}`,
        type: 'SOTD',
        createdAt: post.created_at,
        postId: post.id,
        author: authorSummary,
        track: trackToSummary(track),
        caption: payload.caption || null,
        tag: payload.tag || null,
        reactions,
        commentCount: commentCount || 0,
      } as SOTDCard;

      cards.push(sotdCard);
      console.log('    ✅ Added SOTD card to feed');
    }

    console.log('📊 Total SOTD cards added:', cards.filter(c => c.type === 'SOTD').length);

    // COMMENTED OUT FOR NOW - Trending, Breaking Out, Game Highlights
    /*
    // 2. SEASON Posts (last 48h)
    const { data: seasonPosts } = await supabaseAdmin
      .from('posts')
      .select('*, users(*)')
      .eq('type', 'SEASON')
      .in('user_id', allUserIds)
      .gte('created_at', twoDaysAgo)
      .order('created_at', { ascending: false })
      .limit(10);

    for (const post of seasonPosts || []) {
      const author = post.users as any;
      const payload = post.payload as any;
      const trackIds = payload.spotifyTrackIds || [];

      // Fetch tracks for this season post
      const { data: seasonTracks } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .in('spotify_track_id', trackIds)
        .order('created_at', { ascending: false });

      if (!seasonTracks || seasonTracks.length === 0) continue;

      const authorSummary: UserSummary = {
        id: author.id,
        displayName: author.display_name,
        username: author.username,
        avatarUrl: author.avatar_url,
      };

      const reactions = await getReactionsSummary('POST', post.id, userId);

      cards.push({
        id: `season-${post.id}`,
      type: 'SEASON',
        createdAt: post.created_at,
        postId: post.id,
        author: authorSummary,
        title: payload.title || null,
        tracks: seasonTracks.map(trackToSummary),
        reactions,
      } as SeasonCard);
    }

    // 3. Trending Tracks (last 24h, count plays/posts per track)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    // Get track IDs from snapshots and posts
    const { data: recentSnapshots } = await supabaseAdmin
      .from('now_playing_snapshots')
      .select('track_id')
      .in('user_id', allUserIds)
      .gte('played_at', last24h);

    const { data: recentPosts } = await supabaseAdmin
      .from('posts')
      .select('payload')
      .in('user_id', allUserIds)
      .gte('created_at', last24h);

    // Count occurrences per track
    const trackCounts = new Map<number, number>();
    
    for (const snapshot of recentSnapshots || []) {
      const count = trackCounts.get(snapshot.track_id) || 0;
      trackCounts.set(snapshot.track_id, count + 1);
    }

    for (const post of recentPosts || []) {
      const payload = post.payload as any;
      const trackIds = payload.spotifyTrackId ? [payload.spotifyTrackId] : (payload.spotifyTrackIds || []);
      
      for (const spotifyTrackId of trackIds) {
        const { data: track } = await supabaseAdmin
          .from('tracks')
          .select('id')
          .eq('spotify_track_id', spotifyTrackId)
          .single();

        if (track) {
          const count = trackCounts.get(track.id) || 0;
          trackCounts.set(track.id, count + 1);
        }
      }
    }

    // Get top 3 trending tracks
    const sortedTracks = Array.from(trackCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    if (sortedTracks.length > 0) {
      const trackIds = sortedTracks.map(([trackId]) => trackId);
      const { data: trendingTracks } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .in('id', trackIds);

      const trendingCards = await Promise.all(
        (trendingTracks || []).map(async (track) => {
          const reactions = await getReactionsSummary('TRACK', track.id, userId);
          return {
            ...trackToSummary(track),
            reactions,
          };
        })
      );

      cards.push({
        id: 'trending-now',
      type: 'TRENDING',
        createdAt: new Date().toISOString(),
      title: 'Trending Now',
        tracks: trendingCards,
      } as TrendingCard);
    }

    // 4. Breaking Out (compare last 7 days vs previous 7 days)
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const previous7Days = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

    // Count plays in last 7 days
    const { data: recent7DaysSnapshots } = await supabaseAdmin
      .from('now_playing_snapshots')
      .select('track_id')
      .in('user_id', allUserIds)
      .gte('played_at', last7Days);

    // Count plays in previous 7 days
    const { data: previous7DaysSnapshots } = await supabaseAdmin
      .from('now_playing_snapshots')
      .select('track_id')
      .in('user_id', allUserIds)
      .gte('played_at', previous7Days)
      .lt('played_at', last7Days);

    const recentCounts = new Map<number, number>();
    const previousCounts = new Map<number, number>();

    for (const snapshot of recent7DaysSnapshots || []) {
      const count = recentCounts.get(snapshot.track_id) || 0;
      recentCounts.set(snapshot.track_id, count + 1);
    }

    for (const snapshot of previous7DaysSnapshots || []) {
      const count = previousCounts.get(snapshot.track_id) || 0;
      previousCounts.set(snapshot.track_id, count + 1);
    }

    // Calculate growth
    const growthTracks: Array<{ trackId: number; growth: number }> = [];
    for (const [trackId, recentCount] of recentCounts.entries()) {
      const previousCount = previousCounts.get(trackId) || 0;
      if (previousCount > 0) {
        const growth = ((recentCount - previousCount) / previousCount) * 100;
        if (growth > 0) {
          growthTracks.push({ trackId, growth });
        }
      }
    }

    growthTracks.sort((a, b) => b.growth - a.growth);

    if (growthTracks.length > 0) {
      const topGrowthTrackIds = growthTracks.slice(0, 3).map((t) => t.trackId);
      const { data: breakingTracks } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .in('id', topGrowthTrackIds);

      const breakingCards = await Promise.all(
        (breakingTracks || []).map(async (track) => {
          const growth = growthTracks.find((g) => g.trackId === track.id)?.growth || 0;
          const reactions = await getReactionsSummary('TRACK', track.id, userId);
          return {
            ...trackToSummary(track),
            growthLabel: `+${Math.round(growth)}%`,
            reactions,
          };
        })
      );

      cards.push({
        id: 'breaking-out',
      type: 'BREAKING_OUT',
        createdAt: new Date().toISOString(),
        tracks: breakingCards,
      } as BreakingOutCard);
    }

    // 5. Game Highlight (most missed, most guessed)
    // Note: This assumes game_results has a track_id field
    // If the schema uses game_id instead, you'll need to join with games table
    const { data: gameResults } = await supabaseAdmin
      .from('game_results')
      .select('*')
      .limit(1000); // Get recent game results

    if (gameResults && gameResults.length > 0) {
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

      // Find most missed and most guessed
      let mostMissedTrackId: number | null = null;
      let mostMissedCount = 0;
      for (const [trackId, count] of missedCounts.entries()) {
        if (count > mostMissedCount) {
          mostMissedCount = count;
          mostMissedTrackId = trackId;
        }
      }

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

      if (mostMissedTrack || mostGuessedTrack) {
        cards.push({
          id: 'game-highlight',
      type: 'GAME_HIGHLIGHT',
          createdAt: new Date().toISOString(),
      title: 'Daily Game Highlights',
          mostMissedTrack,
          mostGuessedTrack,
        } as GameHighlightCard);
      }
    }
    */

    // Sort cards by createdAt (newest first)
    cards.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    console.log('🎉 Returning', cards.length, 'total cards to client');
    console.log('   Card types:', cards.map(c => c.type).join(', '));

    res.json({ cards });
  } catch (error: any) {
    console.error('Error fetching feed:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch feed' });
  }
});

export default router;
