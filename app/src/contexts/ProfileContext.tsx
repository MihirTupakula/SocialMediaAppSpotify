import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { profileApi, UserProfile } from '../api/profile';
import { useAuth } from '../hooks/useAuth';

interface ProfileContextValue {
  profile: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: Parameters<typeof profileApi.updateProfile>[0]) => Promise<void>;
  syncSpotifyAvatar: () => Promise<void>;
  uploadAvatar: (imageUri: string) => Promise<void>;
  refreshStats: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { supabaseUser, jwt } = useAuth();
  const isAuthenticated = !!supabaseUser && !!jwt;
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    if (!isAuthenticated) {
      setProfile(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const fetchedProfile = await profileApi.getMyProfile();
      setProfile(fetchedProfile);
    } catch (err: any) {
      setError(err?.message || 'Failed to load profile');
      console.error('ProfileContext: Failed to load profile:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const updateProfile = useCallback(async (data: Parameters<typeof profileApi.updateProfile>[0]) => {
    try {
      const updatedProfile = await profileApi.updateProfile(data);
      setProfile(updatedProfile);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to update profile';
      throw new Error(errorMessage);
    }
  }, []);

  const syncSpotifyAvatar = useCallback(async () => {
    try {
      const avatarUrl = await profileApi.syncSpotifyAvatar();
      setProfile((prev) =>
        prev ? { ...prev, avatarUrl, avatarSource: 'spotify' } : prev
      );
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to sync Spotify avatar';
      throw new Error(errorMessage);
    }
  }, []);

  const uploadAvatar = useCallback(async (imageUri: string) => {
    try {
      const avatarUrl = await profileApi.uploadAvatar(imageUri);
      setProfile((prev) =>
        prev ? { ...prev, avatarUrl, avatarSource: 'custom' } : prev
      );
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to upload avatar';
      throw new Error(errorMessage);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const updatedProfile = await profileApi.refreshStats();
      setProfile(updatedProfile);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to refresh stats';
      throw new Error(errorMessage);
    }
  }, []);

  // Load profile on auth change
  useEffect(() => {
    if (isAuthenticated) {
      refreshProfile();
    } else {
      setProfile(null);
    }
  }, [isAuthenticated, refreshProfile]);

  return (
    <ProfileContext.Provider
      value={{
        profile,
        isLoading,
        error,
        refreshProfile,
        updateProfile,
        syncSpotifyAvatar,
        uploadAvatar,
        refreshStats,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within ProfileProvider');
  }
  return context;
}

