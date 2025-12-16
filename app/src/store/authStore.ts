import { create } from 'zustand';
import { apiClient } from '../api/client';
import { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setToken: async (token) => {
    await apiClient.setAuthToken(token);
  },
  logout: async () => {
    await apiClient.clearAuthToken();
    set({ user: null, isAuthenticated: false });
  },
}));

