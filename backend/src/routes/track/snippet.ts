import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import { TrackSummary } from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';
import { validatePreviewUrl, getFormatFromContentType } from '../../services/preview-validator';
import {
  findDeezerPreview,
  isDeezerUrlExpired,
  cacheDeezerPreviewUrl,
} from '../../services/deezer';

const router = Router();

// =============================================================================
// Types for Preview Sources (Deezer + iTunes only)
// =============================================================================

interface PreviewSource {
  url: string;
  source: 'deezer' | 'itunes';
  format: string; // 'mp3', 'm4a', 'aac', etc.
  validated: boolean;
  isProtected: boolean;
}

interface PreviewSources {
  primary: PreviewSource | null;
  fallbacks: PreviewSource[];
  validationDetails: {
    deezerLookup: boolean;
    deezerCached: boolean;
    deezerExpired: boolean;
    itunesValidation: {
      isValid: boolean;
      isProtected: boolean;
      contentType: string | null;
      format: string;
      error: string | null;
    } | null;
  };
}

// =============================================================================
// Extended Response Type
// =============================================================================

interface ExtendedTrackSnippetResponse {
  track: TrackSummary & {
    previewSources?: PreviewSources;
  };
}

// =============================================================================
// Logging Helper
// =============================================================================

const log = (event: string, data: any) => {
  console.log(`[snippet] ${event}`, JSON.stringify(data));
};

// =============================================================================
// Build Preview Sources (Deezer + iTunes only)
// Priority: 1. Deezer (most reliable, MP3)  2. iTunes (fallback, may be M4P)
// =============================================================================

async function buildPreviewSources(
  track: any,
  requestId: string,
  forceRefresh: boolean = false
): Promise<PreviewSources> {
  const sources: PreviewSource[] = [];
  const buildStartMs = Date.now();

  const trackName = track.name;
  const artistName = track.artist_name;

  const validationDetails: PreviewSources['validationDetails'] = {
    deezerLookup: false,
    deezerCached: false,
    deezerExpired: false,
    itunesValidation: null,
  };

  log('BUILD_PREVIEW_SOURCES_START', {
    requestId,
    trackId: track.id,
    trackName,
    artistName,
    hasCachedDeezer: !!track.deezer_preview_url,
    hasItunesPreview: !!track.itunes_preview_url,
    forceRefresh,
  });

  // ============================================================================
  // SOURCE 1: Deezer (Primary - Most Reliable, Always MP3)
  // ============================================================================
  if (trackName && artistName) {
    validationDetails.deezerLookup = true;

    try {
      let deezerUrl: string | null = null;

      // Check cached URL (unless force refresh)
      if (track.deezer_preview_url && !forceRefresh) {
        const isExpired = isDeezerUrlExpired(track.deezer_preview_url);
        validationDetails.deezerExpired = isExpired;

        if (!isExpired) {
          deezerUrl = track.deezer_preview_url;
          validationDetails.deezerCached = true;

          log('DEEZER_USING_CACHED_URL', {
            requestId,
            url: deezerUrl.substring(0, 80) + '...',
          });
        } else {
          log('DEEZER_CACHED_URL_EXPIRED', {
            requestId,
            willRefresh: true,
          });
        }
      }

      // Fetch fresh URL if needed
      if (!deezerUrl) {
        const deezerStartMs = Date.now();

        log('DEEZER_LOOKUP_START', {
          requestId,
          trackName,
          artistName,
        });

        deezerUrl = await findDeezerPreview(trackName, artistName);

        if (deezerUrl) {
          log('DEEZER_PREVIEW_FOUND', {
            requestId,
            url: deezerUrl.substring(0, 80) + '...',
            ms: Date.now() - deezerStartMs,
          });

          // Cache for future requests (fire-and-forget)
          cacheDeezerPreviewUrl(track.id, deezerUrl).catch((err) => {
            console.warn('[snippet] Failed to cache Deezer URL:', err?.message);
          });
        } else {
          log('DEEZER_PREVIEW_NOT_FOUND', {
            requestId,
            trackName,
            artistName,
            ms: Date.now() - deezerStartMs,
          });
        }
      }

      if (deezerUrl) {
        sources.push({
          url: deezerUrl,
          source: 'deezer',
          format: 'mp3',
          validated: true,
          isProtected: false,
        });
      }
    } catch (err: any) {
      log('DEEZER_LOOKUP_ERROR', {
        requestId,
        error: err?.message,
      });
    }
  }

  // ============================================================================
  // SOURCE 2: iTunes (Fallback - May be M4P protected)
  // ============================================================================
  if (track.itunes_preview_url) {
    log('VALIDATING_ITUNES_PREVIEW', {
      requestId,
      url: track.itunes_preview_url.substring(0, 80) + '...',
    });

    try {
      const itunesStartMs = Date.now();
      const validation = await validatePreviewUrl(track.itunes_preview_url);
      const format = getFormatFromContentType(validation.contentType || '');

      validationDetails.itunesValidation = {
        isValid: validation.isValid,
        isProtected: validation.isProtected,
        contentType: validation.contentType,
        format,
        error: validation.error || null,
      };

      log('ITUNES_VALIDATION_RESULT', {
        requestId,
        isValid: validation.isValid,
        isProtected: validation.isProtected,
        contentType: validation.contentType,
        format,
        ms: Date.now() - itunesStartMs,
      });

      if (validation.isValid && !validation.isProtected) {
        // Double-check: reject M4P format
        if (format === 'm4p') {
          log('ITUNES_M4P_REJECTED', {
            requestId,
            contentType: validation.contentType,
            format,
            reason: 'M4P protected format - cannot play',
          });
        } else {
          sources.push({
            url: track.itunes_preview_url,
            source: 'itunes',
            format,
            validated: true,
            isProtected: false,
          });

          log('ITUNES_PREVIEW_ADDED', {
            requestId,
            format,
          });
        }
      } else {
        log('ITUNES_PREVIEW_REJECTED', {
          requestId,
          isProtected: validation.isProtected,
          contentType: validation.contentType,
          reason: validation.isProtected
            ? 'M4P protected format - cannot play'
            : 'Validation failed',
        });
      }
    } catch (err: any) {
      log('ITUNES_VALIDATION_ERROR', {
        requestId,
        error: err?.message,
      });

      validationDetails.itunesValidation = {
        isValid: false,
        isProtected: false,
        contentType: null,
        format: 'unknown',
        error: err?.message,
      };
    }
  }

  // ============================================================================
  // Build Result
  // ============================================================================
  const [primary, ...fallbacks] = sources;

  log('PREVIEW_SOURCES_BUILT', {
    requestId,
    hasPrimary: !!primary,
    primarySource: primary?.source || 'none',
    primaryFormat: primary?.format || 'none',
    fallbackCount: fallbacks.length,
    fallbackSources: fallbacks.map((s) => s.source),
    totalMs: Date.now() - buildStartMs,
  });

  return {
    primary: primary || null,
    fallbacks,
    validationDetails,
  };
}

// =============================================================================
// Route Handler
// =============================================================================

/**
 * GET /api/track/snippet/:trackId
 * Get track snippet information including validated preview sources.
 *
 * Query params:
 *   - refresh: Set to 'true' to force refresh of cached URLs
 *
 * Returns preview sources with fallback chain:
 * 1. Deezer preview (always MP3, highly reliable)
 * 2. iTunes preview (if valid and not M4P protected)
 *
 * Note: Spotify playback has been removed. SpotifyTrackId is still returned
 * for "Save to Spotify" functionality.
 */
router.get(
  '/:trackId',
  authMiddleware,
  async (req: AuthRequest<{ trackId: string }>, res: Response<ExtendedTrackSnippetResponse>) => {
    const requestId = Math.random().toString(16).slice(2);
    const t0 = Date.now();

    try {
      const { trackId } = req.params;
      const userId = req.user!.id;
      const forceRefresh = req.query.refresh === 'true';

      log('REQUEST_START', {
        requestId,
        trackId,
        userId: userId.substring(0, 8) + '...',
        forceRefresh,
        ts: Date.now(),
      });

      const trackIdNum = parseInt(trackId, 10);
      if (isNaN(trackIdNum)) {
        log('INVALID_TRACK_ID', { requestId, trackId });
        res.status(400).json({ error: 'trackId must be a number' } as any);
        return;
      }

      // Find track in database
      const dbT0 = Date.now();
      const { data: track, error: trackError } = await supabaseAdmin
        .from('tracks')
        .select('*')
        .eq('id', trackIdNum)
        .single();

      if (trackError || !track) {
        log('TRACK_NOT_FOUND', {
          requestId,
          trackIdNum,
          error: trackError?.message,
          dbMs: Date.now() - dbT0,
        });
        res.status(404).json({ error: 'Track not found' } as any);
        return;
      }

      log('TRACK_FOUND', {
        requestId,
        trackIdNum,
        trackName: track.name,
        artistName: track.artist_name,
        hasItunesId: !!track.itunes_track_id,
        hasItunesPreview: !!track.itunes_preview_url,
        hasDeezerPreview: !!track.deezer_preview_url,
        hasSpotifyId: !!track.spotify_track_id,
        dbMs: Date.now() - dbT0,
      });

      // If force refresh, clear cached Deezer URL
      if (forceRefresh && track.deezer_preview_url) {
        log('FORCE_REFRESH_CLEARING_DEEZER_CACHE', {
          requestId,
          trackId: trackIdNum,
        });
        track.deezer_preview_url = null; // Clear for this request
      }

      // Build preview sources (Deezer + iTunes only)
      const previewSources = await buildPreviewSources(track, requestId, forceRefresh);

      // Determine legacy previewUrl for backward compatibility
      const legacyPreviewUrl = previewSources.primary?.url || track.preview_url || null;

      const trackSummary: TrackSummary & { previewSources?: PreviewSources } = {
        id: track.id,
        spotifyTrackId: track.spotify_track_id || null, // Kept for "Save to Spotify" feature
        name: track.name,
        artistName: track.artist_name,
        albumName: track.album_name,
        albumArtUrl: track.itunes_artwork_url || track.album_art_url,
        durationMs: track.duration_ms,
        // Legacy preview URL for backward compatibility
        previewUrl: legacyPreviewUrl,
        // iTunes-specific fields
        itunesTrackId: track.itunes_track_id || null,
        itunesPreviewUrl: track.itunes_preview_url || null,
        itunesArtworkUrl: track.itunes_artwork_url || null,
        // Deprecated
        spotifyPreviewUrl: null,
        highlightStartMs: track.highlight_start_ms,
        // Preview sources with fallback chain (Deezer + iTunes only)
        previewSources: previewSources,
      };

      const totalMs = Date.now() - t0;
      log('RESPONSE_OK', {
        requestId,
        trackIdNum,
        hasPreview: !!legacyPreviewUrl,
        previewSource: previewSources.primary?.source || 'none',
        fallbackCount: previewSources.fallbacks.length,
        sourceOrder: [previewSources.primary?.source, ...previewSources.fallbacks.map((f) => f.source)].filter(
          Boolean
        ),
        hasSpotifyId: !!track.spotify_track_id,
        totalMs,
        ts: Date.now(),
      });

      res.json({ track: trackSummary });
    } catch (error: any) {
      const totalMs = Date.now() - t0;
      console.error('[snippet] ERROR', {
        requestId,
        error: error?.message,
        stack: error?.stack,
        totalMs,
        ts: Date.now(),
      });
      res.status(500).json({ error: error.message || 'Failed to fetch track snippet' } as any);
    }
  }
);

export default router;
