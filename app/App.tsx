import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Linking, Alert } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AudioPlayerProvider } from './src/contexts/AudioPlayerContext';
import { ProfileProvider } from './src/contexts/ProfileContext';
import RootNavigator from './src/navigation/RootNavigator';
import { apiClient } from './src/api/client';
import * as SecureStore from 'expo-secure-store';
import 'react-native-gesture-handler';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

function AppContent() {
  useEffect(() => {
    // Global deep link handler for Spotify OAuth callback
    const handleDeepLink = async (url: string) => {
      try {
        console.log('Deep link received:', url);
        
        if (url.startsWith('spotify-social://auth/spotify/callback')) {
          const urlObj = new URL(url);
          const token = urlObj.searchParams.get('token');
          
          if (token) {
            console.log('Spotify OAuth success, setting token');
            await apiClient.setAuthToken(token);
            await SecureStore.setItemAsync('has_spotify', 'true');
            // Force app to reload auth state by triggering a navigation update
            // The RootNavigator will detect the auth state change via useAuth hook
          }
        } else if (url.startsWith('spotify-social://auth/spotify/error')) {
          const urlObj = new URL(url);
          const message = urlObj.searchParams.get('message');
          console.error('Spotify OAuth error:', message);
          Alert.alert('Spotify Connection Error', decodeURIComponent(message || 'Unknown error'));
        }
      } catch (error) {
        console.error('Error handling deep link:', error);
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
  }, []);

  return <RootNavigator />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <AudioPlayerProvider>
            <ProfileProvider>
              <AppContent />
              <StatusBar style="light" />
            </ProfileProvider>
          </AudioPlayerProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
