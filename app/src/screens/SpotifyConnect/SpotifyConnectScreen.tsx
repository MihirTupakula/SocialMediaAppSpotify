import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { apiClient } from '../../api/client';

const SPOTIFY_LOGIN_URL = process.env.EXPO_PUBLIC_API_URL
  ? `${process.env.EXPO_PUBLIC_API_URL}/auth/spotify/login`
  : 'http://localhost:8080/auth/spotify/login';

export default function SpotifyConnectScreen() {
  const { setToken, setUser } = useAuthStore();

  useEffect(() => {
    // Handle deep link callback with token
    const handleDeepLink = async (url: string) => {
      const urlObj = new URL(url);
      const token = urlObj.searchParams.get('token');

      if (token) {
        await setToken(token);
        // TODO: Fetch user profile and set it
        // For now, just mark as authenticated
        setUser({ id: 'temp', email: 'temp@example.com', created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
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
  }, [setToken, setUser]);

  const handleConnect = async () => {
    try {
      const supported = await Linking.canOpenURL(SPOTIFY_LOGIN_URL);
      if (supported) {
        await Linking.openURL(SPOTIFY_LOGIN_URL);
      } else {
        console.error("Can't open URL:", SPOTIFY_LOGIN_URL);
      }
    } catch (error) {
      console.error('Error opening Spotify login:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Connect Your Spotify</Text>
        <Text style={styles.description}>
          Link your Spotify account to start sharing your music and discovering what your friends are listening to.
        </Text>
      </View>

      <TouchableOpacity style={styles.connectButton} onPress={handleConnect}>
        <Text style={styles.connectButtonText}>Connect with Spotify</Text>
      </TouchableOpacity>

      <Text style={styles.note}>
        You'll be redirected to Spotify to authorize the connection
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 20,
    justifyContent: 'center',
  },
  content: {
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 24,
  },
  connectButton: {
    backgroundColor: '#1DB954',
    borderRadius: 8,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  note: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});

