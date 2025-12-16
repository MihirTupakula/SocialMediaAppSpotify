import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { apiClient } from '../api/client';
import * as SecureStore from 'expo-secure-store';

interface AuthState {
  supabaseUser: User | null;
  jwt: string | null;
  hasSpotify: boolean;
  isLoading: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    supabaseUser: null,
    jwt: null,
    hasSpotify: false,
    isLoading: true,
  });

  useEffect(() => {
    // Check for existing auth
    checkAuth();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setAuthState((prev) => ({
          ...prev,
          supabaseUser: session.user,
        }));
        // Get JWT from backend if needed
        await getBackendJWT(session.user.id);
      } else {
        setAuthState({
          supabaseUser: null,
          jwt: null,
          hasSpotify: false,
          isLoading: false,
        });
        await apiClient.clearAuthToken();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const jwt = await SecureStore.getItemAsync('auth_token');
      const hasSpotify = await SecureStore.getItemAsync('has_spotify') === 'true';

      setAuthState({
        supabaseUser: session?.user ?? null,
        jwt: jwt ?? null,
        hasSpotify,
        isLoading: false,
      });
    } catch (error) {
      console.error('Error checking auth:', error);
      setAuthState((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const getBackendJWT = async (userId: string) => {
    try {
      // TODO: Call backend /auth/session endpoint when available
      // For now, we'll use a placeholder
      const token = await SecureStore.getItemAsync('auth_token');
      if (token) {
        setAuthState((prev) => ({ ...prev, jwt: token }));
      }
    } catch (error) {
      console.error('Error getting backend JWT:', error);
    }
  };

  const setSpotifyConnected = async (connected: boolean) => {
    await SecureStore.setItemAsync('has_spotify', connected ? 'true' : 'false');
    setAuthState((prev) => ({ ...prev, hasSpotify: connected }));
  };

  const setJWT = async (token: string) => {
    await apiClient.setAuthToken(token);
    setAuthState((prev) => ({ ...prev, jwt: token }));
  };

  const logout = async () => {
    await supabase.auth.signOut();
    await apiClient.clearAuthToken();
    await SecureStore.deleteItemAsync('has_spotify');
    setAuthState({
      supabaseUser: null,
      jwt: null,
      hasSpotify: false,
      isLoading: false,
    });
  };

  return {
    ...authState,
    setSpotifyConnected,
    setJWT,
    logout,
  };
}

