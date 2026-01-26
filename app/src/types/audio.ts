/**
 * Audio Player Types
 *
 * Types for the preview audio playback system.
 * Supports Deezer and iTunes preview sources (Spotify playback removed).
 */

/**
 * A single preview audio source
 */
export interface PreviewSource {
  /** The URL of the audio preview */
  url: string;
  /** The source provider (Deezer or iTunes only) */
  source: 'deezer' | 'itunes';
  /** Audio format (mp3, m4a, aac, etc.) */
  format: string;
  /** Whether the URL has been validated */
  validated: boolean;
  /** Whether the format is DRM-protected (M4P) */
  isProtected: boolean;
}

/**
 * Collection of preview sources with fallback chain
 */
export interface PreviewSources {
  /** Primary (preferred) preview source */
  primary: PreviewSource | null;
  /** Fallback sources to try if primary fails */
  fallbacks: PreviewSource[];
  /** Details about URL validation */
  validationDetails?: {
    /** Whether Deezer lookup was performed */
    deezerLookup: boolean;
    /** Whether Deezer URL was from cache */
    deezerCached: boolean;
    /** Whether cached Deezer URL was expired */
    deezerExpired: boolean;
    /** iTunes URL validation result */
    itunesValidation: {
      isValid: boolean;
      isProtected: boolean;
      contentType: string | null;
      format: string;
      error: string | null;
    } | null;
  };
}

/**
 * Extended track snippet with preview sources
 */
export interface TrackSnippet {
  id: number;
  itunesTrackId: string | null;
  spotifyTrackId: string | null; // Kept for "Save to Spotify" feature
  name: string;
  artistName: string;
  albumName: string | null;
  albumArtUrl: string | null;
  durationMs: number | null;
  /** Legacy preview URL (for backward compatibility) */
  previewUrl: string | null;
  /** Preview sources with fallback chain (Deezer + iTunes only) */
  previewSources?: PreviewSources;
  // iTunes-specific fields
  itunesPreviewUrl?: string | null;
  itunesArtworkUrl?: string | null;
}

/**
 * Result of a play operation
 */
export interface PlayResult {
  /** Whether playback started successfully */
  ok: boolean;
  /** The source that was used (if successful) */
  source?: 'deezer' | 'itunes';
  /** Error message (if failed) */
  error?: string;
  /** Whether the failure was due to expired URLs (403) - frontend should retry with forceRefresh */
  needsRefresh?: boolean;
}

/**
 * Audio player state
 */
export interface AudioPlayerState {
  /** Whether audio is currently playing */
  isPlaying: boolean;
  /** Currently playing track ID (or null) */
  currentTrackId: string | null;
  /** Current playback position in milliseconds */
  position: number;
  /** Total duration in milliseconds */
  duration: number;
  /** Whether audio is loading/buffering */
  isLoading: boolean;
  /** The source currently being used for playback */
  currentSource: 'deezer' | 'itunes' | null;
  /** Current error message (if any) */
  error: string | null;
}
