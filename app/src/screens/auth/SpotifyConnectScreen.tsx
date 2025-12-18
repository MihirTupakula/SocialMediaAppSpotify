import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Linking, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { Window } from '../../components/windows/Window';
import { useAuth } from '../../hooks/useAuth';
import { apiClient } from '../../api/client';
import { colors, spacing, typography } from '../../theme';

const getSpotifyLoginUrl = (userId?: string) => {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8080';
  const url = `${baseUrl}/api/auth/spotify/login`;
  if (userId) {
    return `${url}?userId=${encodeURIComponent(userId)}`;
  }
  return url;
};

interface SpotifyConnectScreenProps {
  navigation?: any;
}

export function SpotifyConnectScreen({ navigation }: SpotifyConnectScreenProps) {
  const { setSpotifyConnected, setJWT, supabaseUser } = useAuth();
  const [isCheckingBackend, setIsCheckingBackend] = useState(false);

  const onSuccess = () => {
    // Navigation will be handled by RootNavigator based on auth state
  };

  const onBack = () => {
    navigation?.goBack();
  };

  useEffect(() => {
    // Handle deep link callback
    const handleDeepLink = async (url: string) => {
      try {
        const urlObj = new URL(url);
        const token = urlObj.searchParams.get('token');
        const error = urlObj.searchParams.get('message');

        if (error) {
          Alert.alert('Spotify Connection Error', decodeURIComponent(error));
          return;
        }

        if (token) {
          await setJWT(token);
          await setSpotifyConnected(true);
          onSuccess();
        }
      } catch (error) {
        console.error('Error handling deep link:', error);
        Alert.alert('Error', 'Failed to process Spotify connection');
      }
    };

    // Check if app was opened via deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    // Listen for deep links while app is running
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, [setJWT, setSpotifyConnected]);

  // Check if backend is accessible
  const checkBackendHealth = async (): Promise<boolean> => {
    try {
      const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8080';
      
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), 5000);
      });
      
      // Create fetch promise
      const fetchPromise = fetch(`${baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      // Race between fetch and timeout
      const response = await Promise.race([fetchPromise, timeoutPromise]);
      
      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }
      
      const data = await response.json();
      return data.status === 'ok';
    } catch (error: any) {
      console.error('Backend health check failed:', error);
      return false;
    }
  };

  const handleConnect = async () => {
    try {
      if (!supabaseUser) {
        Alert.alert('Error', 'You must be logged in to connect Spotify');
        return;
      }

      setIsCheckingBackend(true);

      // Check backend health first
      const isBackendHealthy = await checkBackendHealth();

      if (!isBackendHealthy) {
        Alert.alert(
          'Backend Unavailable',
          'The backend server is not running or not accessible. Please ensure the backend is running on port 8080.',
          [{ text: 'OK' }]
        );
        setIsCheckingBackend(false);
        return;
      }

      // Get the Spotify login URL (keep loading state while opening browser)
      const spotifyLoginUrl = getSpotifyLoginUrl(supabaseUser.id);
      console.log('Opening Spotify OAuth URL in browser:', spotifyLoginUrl);

      // Open in system browser
      const supported = await Linking.canOpenURL(spotifyLoginUrl);
      if (supported) {
        await Linking.openURL(spotifyLoginUrl);
        // Loading state will remain until app backgrounds - prevents flicker
      } else {
        Alert.alert('Error', 'Cannot open Spotify authorization URL');
        setIsCheckingBackend(false);
      }
    } catch (error: any) {
      console.error('Error opening Spotify login:', error);
      Alert.alert('Error', error.message || 'Failed to connect to Spotify');
      setIsCheckingBackend(false);
    }
  };

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <View style={styles.content}>
        <Window title="Connect_Spotify.exe" icon="🎵" style={styles.window} onClose={onBack}>
          <View style={styles.innerContent}>
            <Text style={styles.emoji}>🎧</Text>
            <Text style={styles.title}>Connect Your Spotify</Text>
            <Text style={styles.description}>
              Link your Spotify account to start sharing your music and discovering what your friends are listening to.
            </Text>
            <Text style={styles.note}>
              You'll be redirected to Spotify to authorize the connection
            </Text>
          </View>
        </Window>

        <Y2KButton
          title={isCheckingBackend ? "Checking..." : "Connect with Spotify"}
          onPress={handleConnect}
          variant="accent"
          size="large"
          style={styles.button}
          disabled={isCheckingBackend}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  window: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  innerContent: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  emoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  note: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  button: {
    width: '100%',
  },
});

