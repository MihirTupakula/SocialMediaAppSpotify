import { useState, useRef, useEffect } from 'react';
import { Audio } from 'expo-av';

interface AudioPlayerState {
  isPlaying: boolean;
  currentTrackId: string | null;
  position: number;
}

export function useAudioPlayer() {
  const [state, setState] = useState<AudioPlayerState>({
    isPlaying: false,
    currentTrackId: null,
    position: 0,
  });
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const playSnippet = async (previewUrl: string | null, trackId: string, startMs?: number) => {
    if (!previewUrl) {
      console.warn('No preview URL available');
      return;
    }

    try {
      // Stop current playback if any
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      }

      // If same track is playing, just stop it
      if (state.currentTrackId === trackId && state.isPlaying) {
        setState({ isPlaying: false, currentTrackId: null, position: 0 });
        return;
      }

      // Load and play new track
      const { sound } = await Audio.Sound.createAsync(
        { uri: previewUrl },
        { shouldPlay: true, positionMillis: startMs || 0 }
      );

      soundRef.current = sound;
      setState({ isPlaying: true, currentTrackId: trackId, position: startMs || 0 });

      // Handle playback finish
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setState({ isPlaying: false, currentTrackId: null, position: 0 });
        }
      });
    } catch (error) {
      console.error('Error playing audio:', error);
    }
  };

  const stop = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      setState({ isPlaying: false, currentTrackId: null, position: 0 });
    }
  };

  return {
    ...state,
    playSnippet,
    stop,
  };
}

