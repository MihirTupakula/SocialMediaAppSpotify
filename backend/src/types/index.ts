export interface SpotifyTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface SpotifyAccount {
  spotify_user_id: string;
  user_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface JWTPayload {
  userId: string;
  email?: string;
}

export interface User {
  id: string;
  email: string;
  username?: string;
  created_at: string;
  updated_at: string;
}

export interface Track {
  id: string;
  spotify_id: string;
  name: string;
  artist: string;
  album?: string;
  album_art_url?: string;
  duration_ms: number;
  preview_url?: string;
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  track_id: string;
  caption?: string;
  created_at: string;
  updated_at: string;
}

export interface Reaction {
  id: string;
  post_id: string;
  user_id: string;
  reaction_type: 'like' | 'fire' | 'heart' | 'save';
  created_at: string;
}

export interface Friendship {
  id: string;
  user_id: string;
  friend_user_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
}

export interface NowPlayingSnapshot {
  id: string;
  user_id: string;
  track_id: string;
  played_at: string;
  created_at: string;
}

export interface GameResult {
  id: string;
  user_id: string;
  game_type: 'daily' | 'weekly';
  score: number;
  completed_at: string;
  created_at: string;
}

