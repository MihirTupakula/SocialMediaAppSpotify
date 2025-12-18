import { useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { apiClient } from '../api/client';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

interface AuthState {
  supabaseUser: User | null;
  jwt: string | null;
  hasSpotify: boolean;
  isLoading: boolean;
  setAuthState: (state: Partial<Omit<AuthState, 'setAuthState' | 'setSpotifyConnected' | 'setJWT' | 'logout' | 'recheckAuth'>>) => void;
  setSpotifyConnected: (connected: boolean) => Promise<void>;
  setJWT: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  recheckAuth: () => Promise<void>;
}

// Global auth store using Zustand
const useAuthStore = create<AuthState>((set, get) => ({
  supabaseUser: null,
  jwt: null,
  hasSpotify: false,
  isLoading: true,
  setAuthState: (state) => set(state),
  setSpotifyConnected: async (connected: boolean) => {
    await SecureStore.setItemAsync('has_spotify', connected ? 'true' : 'false');
    set({ hasSpotify: connected });
  },
  setJWT: async (token: string) => {
    await apiClient.setAuthToken(token);
    set({ jwt: token });
  },
  logout: async () => {
    await supabase.auth.signOut();
    await apiClient.clearAuthToken();
    await SecureStore.deleteItemAsync('has_spotify');
    set({
      supabaseUser: null,
      jwt: null,
      hasSpotify: false,
      isLoading: false,
    });
  },
  recheckAuth: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const jwt = await SecureStore.getItemAsync('auth_token');
      const hasSpotify = await SecureStore.getItemAsync('has_spotify') === 'true';

      set({
        supabaseUser: session?.user ?? null,
        jwt: jwt ?? null,
        hasSpotify,
        isLoading: false,
      });
    } catch (error) {
      console.error('Error checking auth:', error);
      set({ isLoading: false });
    }
  },
}));

export function useAuth() {
  const authState = useAuthStore();

  useEffect(() => {
    // Check for existing auth on mount
    authState.recheckAuth();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        authState.setAuthState({
          supabaseUser: session.user,
        });
        // Get JWT from backend if needed
        const token = await SecureStore.getItemAsync('auth_token');
        if (token) {
          authState.setAuthState({ jwt: token });
        }
      } else {
        authState.setAuthState({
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

  return authState;
}

