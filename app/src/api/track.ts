import { apiClient } from './client';
import { TrackSummary } from '@shared/types/api';
import { PreviewSources, TrackSnippet } from '../types/audio';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8080';

// Extended response type that includes previewSources
interface ExtendedTrackSnippetResponse {
  track: TrackSummary & {
    previewSources?: PreviewSources;
  };
}

export interface GetSnippetOptions {
  /** Force refresh of cached URLs (e.g., expired Deezer URLs) */
  forceRefresh?: boolean;
}

export const trackApi = {
  /**
   * Get track snippet with preview sources
   * Returns track data with validated preview sources for fallback playback
   * Priority: Deezer (most reliable) → iTunes (fallback)
   *
   * @param trackId - The track ID to fetch
   * @param options - Optional settings (forceRefresh to get fresh URLs)
   */
  getSnippet: async (
    trackId: string,
    options?: GetSnippetOptions
  ): Promise<ExtendedTrackSnippetResponse> => {
    const requestId = Math.random().toString(16).slice(2);
    const t0 = Date.now();

    // Build URL with query params
    const params = new URLSearchParams();
    if (options?.forceRefresh) {
      params.set('refresh', 'true');
    }
    const queryString = params.toString();
    const url = `/api/track/snippet/${trackId}${queryString ? `?${queryString}` : ''}`;

    console.log('[trackApi] GET_SNIPPET_REQUEST', {
      requestId,
      trackId,
      forceRefresh: options?.forceRefresh || false,
      ts: t0,
      url,
      fullUrl: `${API_BASE_URL}${url}`,
    });

    try {
      const response = await apiClient.instance.get(url);
      const ms = Date.now() - t0;

      console.log('[trackApi] GET_SNIPPET_RESPONSE', {
        requestId,
        trackId,
        ms,
        status: response.status,
        statusText: response.statusText,
        hasData: !!response.data,
        hasTrack: !!response.data?.track,
        forceRefresh: options?.forceRefresh || false,
      });

      if (response.data?.track) {
        const track = response.data.track;
        const previewSources = track.previewSources;

        console.log('[trackApi] GET_SNIPPET_TRACK_DATA', {
          requestId,
          trackId,
          trackName: track.name,
          artistName: track.artistName,
          // Preview sources info (Deezer + iTunes only)
          hasPreviewSources: !!previewSources,
          primarySource: previewSources?.primary?.source || 'none',
          primaryFormat: previewSources?.primary?.format || 'none',
          primaryIsProtected: previewSources?.primary?.isProtected || false,
          fallbackCount: previewSources?.fallbacks?.length || 0,
          fallbackSources: previewSources?.fallbacks?.map((f: any) => f.source) || [],
          // Validation details
          deezerCached: previewSources?.validationDetails?.deezerCached || false,
          deezerExpired: previewSources?.validationDetails?.deezerExpired || false,
          // Legacy fields
          hasPreviewUrl: !!track.previewUrl,
          previewUrl: track.previewUrl || 'MISSING',
          previewUrlLength: track.previewUrl?.length || 0,
          previewHost: track.previewUrl ? new URL(track.previewUrl).hostname : null,
          // IDs
          hasSpotifyId: !!track.spotifyTrackId, // Kept for "Save to Spotify" feature
          hasItunesId: !!track.itunesTrackId,
        });
      }

      return response.data;
    } catch (error: any) {
      const ms = Date.now() - t0;
      console.error('[trackApi] GET_SNIPPET_ERROR', {
        requestId,
        trackId,
        ms,
        error: error?.message,
        errorName: error?.name,
        errorCode: error?.code,
        responseStatus: error?.response?.status,
        responseStatusText: error?.response?.statusText,
        responseData: error?.response?.data,
        stack: error?.stack?.substring(0, 500),
      });
      throw error;
    }
  },
};
