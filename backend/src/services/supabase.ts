import { createClient } from '@supabase/supabase-js';
import { config } from '../config';

export const supabaseAdmin = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export interface UserProfile {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  email?: string;
}

export interface CreateUserProfileInput {
  displayName?: string;
  avatarUrl?: string;
  username?: string;
}

/**
 * Get or create a user profile in public.users
 * Verifies the user exists in auth.users first
 */
export async function getOrCreateUserProfile(
  supabaseUserId: string,
  input: CreateUserProfileInput = {}
): Promise<UserProfile> {
  // First verify user exists in auth.users
  const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(supabaseUserId);
  
  if (authError || !authUser) {
    throw new Error(`User ${supabaseUserId} not found in auth.users`);
  }

  // Check if profile exists
  const { data: existingProfile } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', supabaseUserId)
    .single();

  if (existingProfile) {
    // Update if needed
    const updates: Partial<UserProfile> = {};
    if (input.displayName !== undefined) updates.display_name = input.displayName;
    if (input.avatarUrl !== undefined) updates.avatar_url = input.avatarUrl;
    if (input.username !== undefined) updates.username = input.username;

    if (Object.keys(updates).length > 0) {
      const { data: updated } = await supabaseAdmin
        .from('users')
        .update(updates)
        .eq('id', supabaseUserId)
        .select()
        .single();
      
      return {
        id: updated!.id,
        display_name: updated!.display_name,
        username: updated!.username,
        avatar_url: updated!.avatar_url,
      };
    }

    return {
      id: existingProfile.id,
      display_name: existingProfile.display_name,
      username: existingProfile.username,
      avatar_url: existingProfile.avatar_url,
    };
  }

  // Create new profile
  const { data: newProfile, error: createError } = await supabaseAdmin
    .from('users')
    .insert({
      id: supabaseUserId,
      display_name: input.displayName || null,
      username: input.username || null,
      avatar_url: input.avatarUrl || null,
    })
    .select()
    .single();

  if (createError || !newProfile) {
    throw new Error(`Failed to create user profile: ${createError?.message}`);
  }

  return {
    id: newProfile.id,
    display_name: newProfile.display_name,
    username: newProfile.username,
    avatar_url: newProfile.avatar_url,
  };
}

/**
 * Get user profile by ID
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    display_name: data.display_name,
    username: data.username,
    avatar_url: data.avatar_url,
  };
}

/**
 * Check if user has Spotify account linked
 */
export async function hasSpotifyAccount(userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from('spotify_accounts')
    .select('id')
    .eq('user_id', userId)
    .limit(1)
    .single();

  return !!data;
}

/**
 * Get friend IDs for a user (accepted friendships)
 */
export async function getFriendIds(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('friendships')
    .select('friend_user_id')
    .eq('user_id', userId)
    .eq('status', 'ACCEPTED');

  if (error || !data) return [];

  return data.map((f) => f.friend_user_id);
}
