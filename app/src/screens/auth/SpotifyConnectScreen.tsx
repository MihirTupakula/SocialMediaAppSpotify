import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Linking, Alert, Modal, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { WebView } from 'react-native-webview';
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
  const [showWebView, setShowWebView] = useState(false);
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [isCheckingBackend, setIsCheckingBackend] = useState(false);
  
  const onSuccess = () => {
    setShowWebView(false);
    // Navigation will be handled by RootNavigator based on auth state
  };

  const onBack = () => {
    if (showWebView) {
      setShowWebView(false);
    } else {
      navigation?.goBack();
    }
  };

  useEffect(() => {
    // Handle deep link callback
    const handleDeepLink = async (url: string) => {
      try {
        // Close WebView if open
        setShowWebView(false);
        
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

      setIsCheckingBackend(false);

      // Get the Spotify login URL
      const spotifyLoginUrl = getSpotifyLoginUrl(supabaseUser.id);
      console.log('Opening Spotify OAuth URL:', spotifyLoginUrl);
      
      // Show WebView with the OAuth URL
      setWebViewUrl(spotifyLoginUrl);
      setShowWebView(true);
    } catch (error: any) {
      console.error('Error opening Spotify login:', error);
      Alert.alert('Error', error.message || 'Failed to connect to Spotify');
      setIsCheckingBackend(false);
    }
  };

  // Handle WebView navigation state changes
  const handleWebViewNavigationStateChange = (navState: any) => {
    const { url } = navState;
    
    // Check if we're being redirected to the deep link
    if (url && url.startsWith('spotify-social://')) {
      // Close WebView - the deep link handler will process the URL
      setShowWebView(false);
      // The deep link will be handled by the Linking event listener
      return;
    }

    // Check for error URLs
    if (url && url.includes('spotify-social://auth/spotify/error')) {
      setShowWebView(false);
      try {
        const urlObj = new URL(url);
        const errorMessage = urlObj.searchParams.get('message');
        if (errorMessage) {
          Alert.alert('Spotify Connection Error', decodeURIComponent(errorMessage));
        }
      } catch (e) {
        Alert.alert('Error', 'Failed to connect to Spotify');
      }
    }
  };

  return (
    <>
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

      {/* WebView Modal for OAuth Flow */}
      <Modal
        visible={showWebView}
        animationType="slide"
        onRequestClose={() => setShowWebView(false)}
        presentationStyle="pageSheet"
      >
        <View style={styles.webViewContainer}>
          <View style={styles.webViewHeader}>
            <Text style={styles.webViewTitle}>Connecting to Spotify</Text>
            <Y2KButton
              title="Cancel"
              onPress={() => setShowWebView(false)}
              variant="secondary"
              size="small"
            />
          </View>
          {webViewUrl && (
            <WebView
              source={{ uri: webViewUrl }}
              onNavigationStateChange={handleWebViewNavigationStateChange}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error('WebView error:', nativeEvent);
                Alert.alert('Error', 'Failed to load Spotify authorization page');
                setShowWebView(false);
              }}
              onHttpError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error('WebView HTTP error:', nativeEvent);
                if (nativeEvent.statusCode >= 400) {
                  Alert.alert(
                    'Connection Error',
                    `Failed to connect to backend (${nativeEvent.statusCode}). Please ensure the backend is running.`
                  );
                  setShowWebView(false);
                }
              }}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={colors.accent} />
                  <Text style={styles.loadingText}>Loading Spotify authorization...</Text>
                </View>
              )}
            />
          )}
        </View>
      </Modal>
    </>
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
  webViewContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  webViewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  webViewTitle: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
});

