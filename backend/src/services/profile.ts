import { supabaseAdmin } from './supabase';
import { spotifyGet } from './spotify-encrypted';

const log = (event: string, data?: any) => {
  console.log(`[profile] ${event}`, data ? JSON.stringify(data) : '');
};

// ============================================================================
// Types
// ============================================================================

export interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarSource: 'default' | 'spotify' | 'custom';
  bio: string | null;
  profileVisibility: 'public' | 'friends' | 'private';
  showListeningStats: boolean;
  createdAt: string;
  // Stats (if visible)
  stats?: {
    totalPosts: number;
    friendsCount: number;
    topArtists: TopArtist[];
    topTracks: TopTrack[];
  };
  // Relationship with viewer
  relationship?: {
    isSelf: boolean;
    isFriend: boolean;
    isPendingSent: boolean;
    isPendingReceived: boolean;
  };
}

export interface TopArtist {
  id: string;
  name: string;
  imageUrl: string | null;
  genres: string[];
  spotifyUrl: string | null;
}

export interface TopTrack {
  id: string;
  name: string;
  artistName: string;
  albumName: string;
  imageUrl: string | null;
  spotifyUrl: string | null;
}

// ============================================================================
// Profile Fetching
// ============================================================================

/**
 * Get a user's profile by ID or username
 */
export async function getUserProfile(
  targetUserId: string,
  viewerUserId: string | null
): Promise<UserProfile | null> {
  log('GET_PROFILE_START', { targetUserId, viewerUserId });

  // Fetch user from database
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', targetUserId)
    .single();

  if (error || !user) {
    log('GET_PROFILE_NOT_FOUND', { targetUserId, error: error?.message });
    return null;
  }

  // Determine relationship
  const relationship = await getRelationship(targetUserId, viewerUserId);

  // Check if viewer can see this profile
  const canViewProfile = canView(user, relationship, viewerUserId);
  const canViewStats = canViewProfile && (user.show_listening_stats ?? true);

  // Build profile response
  const profile: UserProfile = {
    id: user.id,
    username: user.username || 'unknown',
    displayName: user.display_name || user.username || 'Unknown',
    avatarUrl: user.avatar_url,
    avatarSource: (user.avatar_source as 'default' | 'spotify' | 'custom') || 'default',
    bio: canViewProfile ? user.bio : null,
    profileVisibility: (user.profile_visibility as 'public' | 'friends' | 'private') || 'public',
    showListeningStats: user.show_listening_stats ?? true,
    createdAt: user.created_at,
    relationship,
  };

  // Add stats if viewer can see them
  if (canViewStats) {
    profile.stats = await getProfileStats(targetUserId, user);
  }

  log('GET_PROFILE_SUCCESS', {
    targetUserId,
    canViewProfile,
    canViewStats,
    hasStats: !!profile.stats,
  });

  return profile;
}

/**
 * Get profile by username
 */
export async function getUserProfileByUsername(
  username: string,
  viewerUserId: string | null
): Promise<UserProfile | null> {
  // Find user by username
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('username', username)
    .single();

  if (error || !user) {
    return null;
  }

  return getUserProfile(user.id, viewerUserId);
}

// ============================================================================
// Relationship Helpers
// ============================================================================

interface Relationship {
  isSelf: boolean;
  isFriend: boolean;
  isPendingSent: boolean;
  isPendingReceived: boolean;
}

async function getRelationship(
  targetUserId: string,
  viewerUserId: string | null
): Promise<Relationship> {
  const result: Relationship = {
    isSelf: targetUserId === viewerUserId,
    isFriend: false,
    isPendingSent: false,
    isPendingReceived: false,
  };

  if (!viewerUserId || result.isSelf) {
    return result;
  }

  // Check friendship status
  const { data: friendships } = await supabaseAdmin
    .from('friendships')
    .select('user_id, friend_user_id, status')
    .or(
      `and(user_id.eq.${viewerUserId},friend_user_id.eq.${targetUserId}),` +
      `and(user_id.eq.${targetUserId},friend_user_id.eq.${viewerUserId})`
    );

  if (friendships) {
    for (const f of friendships) {
      const status = (f.status || '').toLowerCase();
      if (status === 'accepted') {
        result.isFriend = true;
      } else if (status === 'pending') {
        if (f.user_id === viewerUserId) {
          result.isPendingSent = true;
        } else {
          result.isPendingReceived = true;
        }
      }
    }
  }

  return result;
}

function canView(
  user: any,
  relationship: Relationship,
  viewerUserId: string | null
): boolean {
  if (relationship.isSelf) return true;

  const visibility = user.profile_visibility || 'public';

  switch (visibility) {
    case 'public':
      return true;
    case 'friends':
      return relationship.isFriend;
    case 'private':
      return false;
    default:
      return true;
  }
}

// ============================================================================
// Profile Stats
// ============================================================================

async function getProfileStats(
  userId: string,
  user: any
): Promise<UserProfile['stats']> {
  // Check if we have cached stats that are recent (less than 1 hour old)
  const cacheAge = user.music_stats_updated_at
    ? Date.now() - new Date(user.music_stats_updated_at).getTime()
    : Infinity;

  const cacheValid = cacheAge < 60 * 60 * 1000; // 1 hour

  let topArtists: TopArtist[] = [];
  let topTracks: TopTrack[] = [];

  if (cacheValid && user.top_artists_cache && user.top_tracks_cache) {
    log('USING_CACHED_STATS', { userId, cacheAgeMinutes: Math.round(cacheAge / 60000) });
    topArtists = user.top_artists_cache;
    topTracks = user.top_tracks_cache;
  } else {
    // Fetch fresh stats from Spotify (if connected)
    try {
      const freshStats = await fetchSpotifyStats(userId);
      topArtists = freshStats.topArtists;
      topTracks = freshStats.topTracks;

      // Cache the results (fire-and-forget)
      cacheUserStats(userId, topArtists, topTracks).catch((err) => {
        console.warn('Failed to cache stats:', err);
      });
    } catch (err) {
      log('SPOTIFY_STATS_FETCH_FAILED', { userId, error: (err as Error).message });
      // Use cached data as fallback even if stale
      if (user.top_artists_cache) topArtists = user.top_artists_cache;
      if (user.top_tracks_cache) topTracks = user.top_tracks_cache;
    }
  }

  // Get post count
  const { count: totalPosts } = await supabaseAdmin
    .from('posts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('type', 'SOTD');

  // Get friends count (check both directions and normalize status)
  const { data: allFriendships } = await supabaseAdmin
    .from('friendships')
    .select('status')
    .or(`user_id.eq.${userId},friend_user_id.eq.${userId}`);
  
  const friendsCount = allFriendships?.filter(
    (f) => (f.status || '').toLowerCase() === 'accepted'
  ).length || 0;

  return {
    totalPosts: totalPosts || 0,
    friendsCount: friendsCount || 0,
    topArtists,
    topTracks,
  };
}

async function fetchSpotifyStats(userId: string): Promise<{
  topArtists: TopArtist[];
  topTracks: TopTrack[];
}> {
  log('FETCHING_SPOTIFY_STATS', { userId });

  // Fetch top artists
  const artistsResponse = await spotifyGet<{ items: any[] }>(userId, '/me/top/artists', {
    time_range: 'medium_term', // Last 6 months
    limit: 10,
  });

  const topArtists: TopArtist[] = artistsResponse.items.map((artist: any) => ({
    id: artist.id,
    name: artist.name,
    imageUrl: artist.images?.[0]?.url || null,
    genres: artist.genres?.slice(0, 3) || [],
    spotifyUrl: artist.external_urls?.spotify || null,
  }));

  // Fetch top tracks
  const tracksResponse = await spotifyGet<{ items: any[] }>(userId, '/me/top/tracks', {
    time_range: 'medium_term',
    limit: 10,
  });

  const topTracks: TopTrack[] = tracksResponse.items.map((track: any) => ({
    id: track.id,
    name: track.name,
    artistName: track.artists?.map((a: any) => a.name).join(', ') || 'Unknown',
    albumName: track.album?.name || 'Unknown',
    imageUrl: track.album?.images?.[0]?.url || null,
    spotifyUrl: track.external_urls?.spotify || null,
  }));

  log('SPOTIFY_STATS_FETCHED', {
    userId,
    artistCount: topArtists.length,
    trackCount: topTracks.length,
  });

  return { topArtists, topTracks };
}

async function cacheUserStats(
  userId: string,
  topArtists: TopArtist[],
  topTracks: TopTrack[]
): Promise<void> {
  await supabaseAdmin
    .from('users')
    .update({
      top_artists_cache: topArtists,
      top_tracks_cache: topTracks,
      music_stats_updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  log('STATS_CACHED', { userId });
}

// ============================================================================
// Profile Picture
// ============================================================================

/**
 * Sync profile picture from Spotify
 */
export async function syncSpotifyProfilePicture(userId: string): Promise<string | null> {
  log('SYNC_SPOTIFY_AVATAR_START', { userId });

  try {
    const userResponse = await spotifyGet<{ images: Array<{ url: string }> }>(userId, '/me');
    const avatarUrl = userResponse.images?.[0]?.url || null;

    if (avatarUrl) {
      await supabaseAdmin
        .from('users')
        .update({
          avatar_url: avatarUrl,
          avatar_source: 'spotify',
          profile_updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      log('SYNC_SPOTIFY_AVATAR_SUCCESS', { userId, avatarUrl: avatarUrl.substring(0, 50) });
    }

    return avatarUrl;
  } catch (err) {
    log('SYNC_SPOTIFY_AVATAR_FAILED', { userId, error: (err as Error).message });
    return null;
  }
}

/**
 * Update profile with custom avatar URL (from upload)
 */
export async function updateProfileAvatar(
  userId: string,
  avatarUrl: string
): Promise<void> {
  await supabaseAdmin
    .from('users')
    .update({
      avatar_url: avatarUrl,
      avatar_source: 'custom',
      profile_updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  log('CUSTOM_AVATAR_UPDATED', { userId });
}

// ============================================================================
// Profile Updates
// ============================================================================

export interface ProfileUpdateData {
  displayName?: string;
  bio?: string;
  profileVisibility?: 'public' | 'friends' | 'private';
  showListeningStats?: boolean;
}

export async function updateUserProfile(
  userId: string,
  data: ProfileUpdateData
): Promise<void> {
  const updateData: any = {
    profile_updated_at: new Date().toISOString(),
  };

  if (data.displayName !== undefined) {
    updateData.display_name = data.displayName;
  }
  if (data.bio !== undefined) {
    updateData.bio = data.bio;
  }
  if (data.profileVisibility !== undefined) {
    updateData.profile_visibility = data.profileVisibility;
  }
  if (data.showListeningStats !== undefined) {
    updateData.show_listening_stats = data.showListeningStats;
  }

  await supabaseAdmin.from('users').update(updateData).eq('id', userId);

  log('PROFILE_UPDATED', { userId, fields: Object.keys(data) });
}

// ============================================================================
// Friends List
// ============================================================================

export interface FriendListItem {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  friendsSince: string;
}

export async function getUserFriends(userId: string): Promise<FriendListItem[]> {
  // Get friendships where user is either user_id or friend_user_id AND status is accepted
  const { data: friendships, error } = await supabaseAdmin
    .from('friendships')
    .select(`
      id,
      user_id,
      friend_user_id,
      status,
      created_at,
      user:users!friendships_user_id_fkey (
        id,
        username,
        display_name,
        avatar_url
      ),
      friend:users!friendships_friend_user_id_fkey (
        id,
        username,
        display_name,
        avatar_url
      )
    `)
    .or(`user_id.eq.${userId},friend_user_id.eq.${userId}`)
    .eq('status', 'accepted');

  if (error) {
    log('GET_FRIENDS_ERROR', { userId, error: error?.message });
    return [];
  }

  if (!friendships || friendships.length === 0) {
    return [];
  }

  // Map to friend list items
  const friends: FriendListItem[] = friendships
    .map((f: any) => {
      // Determine which user is the friend (not the current user)
      const friendUser = f.user_id === userId ? f.friend : f.user;

      if (!friendUser) {
        return null;
      }

      return {
        id: friendUser.id,
        username: friendUser.username || 'unknown',
        displayName: friendUser.display_name,
        avatarUrl: friendUser.avatar_url,
        friendsSince: f.created_at,
      };
    })
    .filter((f): f is FriendListItem => f !== null);

  return friends;
}

