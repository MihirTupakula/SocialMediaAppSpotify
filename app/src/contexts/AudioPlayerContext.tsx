/**
 * Audio Player Context
 *
 * Preview-only audio player using expo-av.
 * Supports Deezer and iTunes previews (Spotify playback removed).
 *
 * Priority: Deezer (most reliable, MP3) → iTunes (fallback, M4A)
 */

import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { PreviewSource, PreviewSources, PlayResult, AudioPlayerState } from '../types/audio';

// =============================================================================
// Logging
// =============================================================================

const LOG_PREFIX = '[audio]';
const instanceId = Math.random().toString(36).substring(2, 10);

function log(event: string, data?: any) {
  console.log(`${LOG_PREFIX}[${instanceId}] ${event}`, data ? JSON.stringify(data) : '');
}

function logError(event: string, error: any, data?: any) {
  console.error(`${LOG_PREFIX}[${instanceId}] ${event}`, {
    error: error?.message || String(error),
    ...data,
  });
}

// =============================================================================
// URL Validation
// =============================================================================

interface UrlValidationResult {
  ok: boolean;
  statusCode: number | null;
  contentType: string | null;
  contentLength: number | null;
  isProtected: boolean;
  error?: string;
}

async function validateAudioUrl(url: string): Promise<UrlValidationResult> {
  const startTime = Date.now();
  log('URL_VALIDATE_START', { url: url.substring(0, 80) + '...' });

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const contentType = response.headers.get('content-type') || '';
    const contentLength = parseInt(response.headers.get('content-length') || '0', 10);
    const isProtected = contentType.toLowerCase().includes('m4p');

    const result = {
      ok: response.ok && !isProtected,
      statusCode: response.status,
      contentType,
      contentLength,
      isProtected,
    };

    log('URL_VALIDATE_SUCCESS', {
      url: url.substring(0, 80) + '...',
      ...result,
      ms: Date.now() - startTime,
    });

    return result;
  } catch (error: any) {
    const result = {
      ok: false,
      statusCode: null,
      contentType: null,
      contentLength: null,
      isProtected: false,
      error: error?.message || 'Validation failed',
    };

    logError('URL_VALIDATE_FAILED', error, {
      url: url.substring(0, 80) + '...',
      ms: Date.now() - startTime,
    });

    return result;
  }
}

// =============================================================================
// Context Value Type
// =============================================================================

interface AudioPlayerContextValue extends AudioPlayerState {
  play: (trackId: string, sources: PreviewSources) => Promise<PlayResult>;
  playUrl: (trackId: string, previewUrl: string) => Promise<PlayResult>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  toggle: (trackId: string, sources: PreviewSources) => Promise<PlayResult>;
  toggleUrl: (trackId: string, previewUrl: string) => Promise<PlayResult>;
  seek: (positionMs: number) => Promise<void>;
  stopSnippet: () => Promise<void>;
}

// =============================================================================
// Context
// =============================================================================

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

// =============================================================================
// Provider
// =============================================================================

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const currentOperationRef = useRef<number>(0);
  const audioModeConfiguredRef = useRef<boolean>(false);

  const [state, setState] = useState<AudioPlayerState>({
    isPlaying: false,
    currentTrackId: null,
    position: 0,
    duration: 0,
    isLoading: false,
    currentSource: null,
    error: null,
  });

  // ---------------------------------------------------------------------------
  // Audio Mode Configuration
  // ---------------------------------------------------------------------------

  const configureAudioMode = useCallback(async (force: boolean = false) => {
    if (audioModeConfiguredRef.current && !force) {
      return true;
    }

    try {
      if (typeof Audio.setAudioModeAsync !== 'function') {
        log('AUDIO_MODE_API_UNAVAILABLE');
        return false;
      }

      // Minimal safe configuration
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });

      audioModeConfiguredRef.current = true;
      log('AUDIO_MODE_CONFIGURED', { force });
      return true;
    } catch (error: any) {
      logError('AUDIO_MODE_ERROR', error, {
        note: 'Non-critical - will attempt playback anyway',
      });
      return false;
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  useEffect(() => {
    log('PROVIDER_MOUNT', { instanceId });
    configureAudioMode();

    return () => {
      log('PROVIDER_UNMOUNT', { instanceId });
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, [configureAudioMode]);

  // ---------------------------------------------------------------------------
  // Playback Status Handler
  // ---------------------------------------------------------------------------

  const handlePlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      if (status.error) {
        logError('PLAYBACK_STATUS_ERROR', status.error);
        setState((prev) => ({
          ...prev,
          isPlaying: false,
          isLoading: false,
          error: typeof status.error === 'string' ? status.error : 'Playback error',
        }));
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      isPlaying: status.isPlaying,
      position: status.positionMillis || 0,
      duration: status.durationMillis || 0,
      isLoading: status.isBuffering,
      error: null,
    }));

    if (status.didJustFinish) {
      log('PLAYBACK_FINISHED');
      setState((prev) => ({
        ...prev,
        isPlaying: false,
        currentTrackId: null,
        position: 0,
        currentSource: null,
      }));
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Stop
  // ---------------------------------------------------------------------------

  const stop = useCallback(async () => {
    log('STOP_REQUESTED');

    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch (err) {
        // Ignore stop errors
      }
      soundRef.current = null;
    }

    setState({
      isPlaying: false,
      currentTrackId: null,
      position: 0,
      duration: 0,
      isLoading: false,
      currentSource: null,
      error: null,
    });
  }, []);

  // ---------------------------------------------------------------------------
  // Try Play Source (with retry logic)
  // ---------------------------------------------------------------------------

  const tryPlaySource = useCallback(
    async (
      source: PreviewSource,
      operationId: number,
      attemptNumber: number = 1
    ): Promise<{ ok: boolean; error?: string; needsRefresh?: boolean }> => {
      const maxAttempts = 2;

      log('TRY_PLAY_SOURCE', {
        source: source.source,
        format: source.format,
        url: source.url.substring(0, 80) + '...',
        attempt: attemptNumber,
      });

      // 1. Validate URL first
      const validation = await validateAudioUrl(source.url);

      if (!validation.ok) {
        // Check for 403 (expired Deezer URL)
        if (validation.statusCode === 403 && source.source === 'deezer') {
          log('URL_EXPIRED_403', {
            source: source.source,
            statusCode: 403,
            note: 'URL expired - frontend should retry with forceRefresh',
          });
          return {
            ok: false,
            error: `${source.source} URL expired (403)`,
            needsRefresh: true,
          };
        }

        return {
          ok: false,
          error: validation.isProtected
            ? `${source.source} returned protected format (M4P)`
            : `${source.source} URL invalid: ${validation.error || validation.statusCode}`,
        };
      }

      // Check operation validity
      if (currentOperationRef.current !== operationId) {
        return { ok: false, error: 'Operation cancelled' };
      }

      // 2. Reset audio mode on retry attempts
      if (attemptNumber > 1) {
        log('RESETTING_AUDIO_MODE_FOR_RETRY', { attempt: attemptNumber });
        audioModeConfiguredRef.current = false;
        await configureAudioMode(true);
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      // 3. Clean up any existing sound first
      if (soundRef.current) {
        log('CLEANING_UP_EXISTING_SOUND');
        try {
          await soundRef.current.unloadAsync();
        } catch {
          // Ignore cleanup errors
        }
        soundRef.current = null;
      }

      // 4. Create and play sound
      try {
        log('SOUND_CREATE_START', {
          source: source.source,
          format: source.format,
          attempt: attemptNumber,
        });

        // Create sound without auto-play
        const { sound } = await Audio.Sound.createAsync(
          { uri: source.url },
          {
            shouldPlay: false,
            progressUpdateIntervalMillis: 250,
          },
          handlePlaybackStatusUpdate
        );

        log('SOUND_CREATED_SUCCESSFULLY', {
          source: source.source,
          attempt: attemptNumber,
        });

        // Check operation validity before playing
        if (currentOperationRef.current !== operationId) {
          await sound.unloadAsync();
          return { ok: false, error: 'Operation cancelled' };
        }

        // Explicitly start playback
        log('SOUND_PLAY_START', { source: source.source });
        await sound.playAsync();

        soundRef.current = sound;

        log('PLAY_SUCCESS', {
          source: source.source,
          format: source.format,
          attempt: attemptNumber,
        });

        return { ok: true };
      } catch (error: any) {
        const errorMsg = error?.message || 'Sound creation failed';
        const avErrorMatch = errorMsg.match(/-(\d+)/g);
        const avErrorCodes = avErrorMatch ? avErrorMatch.join(', ') : 'unknown';

        logError('PLAY_SOURCE_FAILED', error, {
          source: source.source,
          format: source.format,
          avFoundationCodes: avErrorCodes,
          attempt: attemptNumber,
        });

        // Retry once on AVFoundation errors
        const isAVFoundationError = errorMsg.includes('-11800') || errorMsg.includes('-12746');

        if (attemptNumber < maxAttempts && isAVFoundationError) {
          log('WILL_RETRY_DUE_TO_AVFOUNDATION_ERROR', {
            source: source.source,
            nextAttempt: attemptNumber + 1,
            avErrorCodes,
          });

          await new Promise((resolve) => setTimeout(resolve, 300));
          return tryPlaySource(source, operationId, attemptNumber + 1);
        }

        return { ok: false, error: errorMsg };
      }
    },
    [configureAudioMode, handlePlaybackStatusUpdate]
  );

  // ---------------------------------------------------------------------------
  // Play (with fallback chain)
  // ---------------------------------------------------------------------------

  const play = useCallback(
    async (trackId: string, sources: PreviewSources): Promise<PlayResult> => {
      const operationId = ++currentOperationRef.current;
      const startTime = Date.now();

      log('PLAY_REQUESTED', {
        trackId,
        operationId,
        hasPrimary: !!sources.primary,
        fallbackCount: sources.fallbacks.length,
      });

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      // Stop current playback first
      await stop();

      // Ensure audio mode is configured
      await configureAudioMode();

      // Build source chain: primary first, then fallbacks
      const sourceChain: PreviewSource[] = [];
      if (sources.primary) sourceChain.push(sources.primary);
      sourceChain.push(...sources.fallbacks);

      if (sourceChain.length === 0) {
        log('NO_SOURCES_AVAILABLE', { trackId });
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: 'No preview available',
        }));
        return { ok: false, error: 'No preview available for this track' };
      }

      log('SOURCE_CHAIN', {
        trackId,
        totalSources: sourceChain.length,
        sources: sourceChain.map((s, index) => ({
          priority: index + 1,
          source: s.source,
          format: s.format,
          validated: s.validated,
        })),
        note:
          sourceChain.length > 0
            ? `Will try: ${sourceChain.map((s) => s.source).join(' → ')}`
            : 'No sources available',
      });

      // Try each source in order
      const errors: string[] = [];
      let needsRefresh = false;

      for (let i = 0; i < sourceChain.length; i++) {
        const source = sourceChain[i];

        // Check if operation was cancelled
        if (currentOperationRef.current !== operationId) {
          log('OPERATION_CANCELLED', { trackId, operationId });
          return { ok: false, error: 'Operation cancelled' };
        }

        const result = await tryPlaySource(source, operationId);

        if (result.ok) {
          setState((prev) => ({
            ...prev,
            isPlaying: true,
            currentTrackId: trackId,
            isLoading: false,
            currentSource: source.source,
            error: null,
          }));

          log('PLAY_COMPLETE', {
            trackId,
            source: source.source,
            totalMs: Date.now() - startTime,
          });

          return { ok: true, source: source.source };
        }

        // Track if any source needs refresh
        if (result.needsRefresh) {
          needsRefresh = true;
        }

        // Log failure and continue to next source
        errors.push(`${source.source}: ${result.error}`);

        log('SOURCE_FAILED_TRYING_NEXT', {
          failedSource: source.source,
          error: result.error,
          needsRefresh: result.needsRefresh,
          remainingSources: sourceChain.length - i - 1,
        });
      }

      // All sources failed
      logError('ALL_SOURCES_FAILED', new Error(errors.join('; ')), {
        trackId,
        attemptedSources: sourceChain.length,
        needsRefresh,
        totalMs: Date.now() - startTime,
      });

      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'Preview playback failed',
      }));

      return {
        ok: false,
        error: 'Preview playback failed. Please try a different track.',
        needsRefresh,
      };
    },
    [stop, configureAudioMode, tryPlaySource]
  );

  // ---------------------------------------------------------------------------
  // Play URL (Legacy backward compatibility)
  // ---------------------------------------------------------------------------

  const playUrl = useCallback(
    async (trackId: string, previewUrl: string): Promise<PlayResult> => {
      if (!previewUrl || previewUrl.trim().length === 0) {
        return { ok: false, error: 'No preview URL provided' };
      }

      // Convert single URL to PreviewSources format
      const sources: PreviewSources = {
        primary: {
          url: previewUrl,
          source: previewUrl.includes('deezer') ? 'deezer' : 'itunes',
          format: previewUrl.includes('.mp3') ? 'mp3' : previewUrl.includes('.m4a') ? 'm4a' : 'unknown',
          validated: false,
          isProtected: false,
        },
        fallbacks: [],
      };

      return play(trackId, sources);
    },
    [play]
  );

  // ---------------------------------------------------------------------------
  // Pause / Resume
  // ---------------------------------------------------------------------------

  const pause = useCallback(async () => {
    log('PAUSE_REQUESTED');
    if (soundRef.current) {
      try {
        await soundRef.current.pauseAsync();
        setState((prev) => ({ ...prev, isPlaying: false }));
      } catch (err) {
        logError('PAUSE_ERROR', err);
      }
    }
  }, []);

  const resume = useCallback(async () => {
    log('RESUME_REQUESTED');
    if (soundRef.current) {
      try {
        await soundRef.current.playAsync();
        setState((prev) => ({ ...prev, isPlaying: true }));
      } catch (err) {
        logError('RESUME_ERROR', err);
      }
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Toggle
  // ---------------------------------------------------------------------------

  const toggle = useCallback(
    async (trackId: string, sources: PreviewSources): Promise<PlayResult> => {
      // Same track - toggle play/pause
      if (state.currentTrackId === trackId) {
        if (state.isPlaying) {
          await pause();
        } else {
          await resume();
        }
        return { ok: true, source: state.currentSource || undefined };
      }

      // Different track - play new
      return play(trackId, sources);
    },
    [state.currentTrackId, state.isPlaying, state.currentSource, pause, resume, play]
  );

  const toggleUrl = useCallback(
    async (trackId: string, previewUrl: string): Promise<PlayResult> => {
      // Same track - toggle play/pause
      if (state.currentTrackId === trackId) {
        if (state.isPlaying) {
          await pause();
        } else {
          if (soundRef.current) {
            await resume();
          } else if (previewUrl) {
            return playUrl(trackId, previewUrl);
          } else {
            return { ok: false, error: 'Cannot resume: no sound or URL' };
          }
        }
        return { ok: true, source: state.currentSource || undefined };
      }

      // Different track - play new
      return playUrl(trackId, previewUrl);
    },
    [state.currentTrackId, state.isPlaying, state.currentSource, pause, resume, playUrl]
  );

  // ---------------------------------------------------------------------------
  // Seek
  // ---------------------------------------------------------------------------

  const seek = useCallback(async (positionMs: number) => {
    if (soundRef.current) {
      try {
        await soundRef.current.setPositionAsync(positionMs);
      } catch (err) {
        logError('SEEK_ERROR', err);
      }
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Context Value
  // ---------------------------------------------------------------------------

  const value: AudioPlayerContextValue = {
    ...state,
    play,
    playUrl,
    pause,
    resume,
    stop,
    toggle,
    toggleUrl,
    seek,
    stopSnippet: stop,
  };

  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
}

// =============================================================================
// Hook
// =============================================================================

export function useAudioPlayer(): AudioPlayerContextValue {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  }
  return context;
}

export default AudioPlayerContext;
