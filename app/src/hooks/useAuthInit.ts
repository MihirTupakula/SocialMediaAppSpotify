import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { apiClient } from '../api/client';
import * as SecureStore from 'expo-secure-store';

export function useAuthInit() {
  const { setUser, isLoading } = useAuthStore();

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = await SecureStore.getItemAsync('auth_token');
        if (token) {
          // TODO: Fetch user profile from API
          // For now, just mark as authenticated if token exists
          // In production, validate token and fetch user
          useAuthStore.setState({ isLoading: false });
        } else {
          useAuthStore.setState({ isLoading: false, isAuthenticated: false });
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        useAuthStore.setState({ isLoading: false });
      }
    };

    initAuth();
  }, [setUser]);

  return { isLoading };
}

