// Shared API Types

// SOTD Tags
export type SOTDTagId = 'gym' | 'work' | 'sleep' | 'roadtrip' | 'party' | 'study' | 'chill' | 'feels' | 'morning' | 'night';

export type UserSummary = {
  id: string;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
};

export type TrackSummary = {
  id: number;
  spotifyTrackId: string | null; // Can be null if no Spotify match found
  name: string;
  artistName: string;
  albumName: string | null;
  albumArtUrl: string | null;
  durationMs: number | null;
  // iTunes preview URL (30s AAC) - primary preview source
  previewUrl: string | null;
  // Deprecated fields (kept for backward compatibility)
  spotifyPreviewUrl?: string | null;
  highlightStartMs: number | null;
  // New iTunes fields
  itunesTrackId?: string | null;
  itunesPreviewUrl?: string | null;
  itunesArtworkUrl?: string | null;
};

export type ReactionsSummary = {
  total: number;
  countsByType: {
    LIKE: number;
    FIRE: number;
    WOW: number;
    FUNNY: number;
  };
  currentUserReaction: 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY' | null;
};

// Explore – Stories
export type StoryTrack = TrackSummary & {
  playedAt: string; // ISO
};

export type FriendStory = {
  friend: UserSummary;
  isListeningNow: boolean;
  currentTrack: StoryTrack | null;
  recentTracks: StoryTrack[];
};

export type GetExploreStoriesResponse = {
  stories: FriendStory[];
};

// Explore – Feed
export type BaseCard = {
  id: string;
  type: 'SOTD' | 'SEASON' | 'TRENDING' | 'BREAKING_OUT' | 'GAME_HIGHLIGHT';
  createdAt: string;
};

export type SOTDCard = BaseCard & {
  type: 'SOTD';
  postId: number;
  author: UserSummary;
  track: TrackSummary;
  caption: string | null;
  tag: SOTDTagId | null;
  reactions: ReactionsSummary;
  commentCount: number;
};

export type SeasonCard = BaseCard & {
  type: 'SEASON';
  postId: number;
  author: UserSummary;
  title: string | null;
  tracks: TrackSummary[];
  reactions: ReactionsSummary;
};

export type TrendingCard = BaseCard & {
  type: 'TRENDING';
  title: string;
  tracks: (TrackSummary & { reactions: ReactionsSummary })[];
};

export type BreakingOutCard = BaseCard & {
  type: 'BREAKING_OUT';
  tracks: (TrackSummary & {
    growthLabel: string;
    reactions: ReactionsSummary;
  })[];
};

export type GameHighlightCard = BaseCard & {
  type: 'GAME_HIGHLIGHT';
  title: string;
  mostMissedTrack?: TrackSummary & { reactions: ReactionsSummary };
  mostGuessedTrack?: TrackSummary & { reactions: ReactionsSummary };
};

export type ExploreCard =
  | SOTDCard
  | SeasonCard
  | TrendingCard
  | BreakingOutCard
  | GameHighlightCard;

export type GetExploreFeedResponse = {
  cards: ExploreCard[];
};

// Posts (Creation)
export type CreateSOTDBody = {
  // Either provide itunesTrackId (new way) or spotifyTrackId (legacy)
  itunesTrackId?: string;
  spotifyTrackId?: string; // Legacy - kept for backward compatibility
  // iTunes track data (required when using itunesTrackId)
  trackData?: {
    name: string;
    artistName: string;
    albumName: string;
    previewUrl: string;
    artworkUrl: string;
    durationMs: number;
    genre?: string;
  };
  caption?: string;
  tag?: SOTDTagId;
};

export type CreateSOTDResponse = {
  postId: number;
  post: SOTDCard;
};

export type CreateSeasonBody = {
  spotifyTrackIds: string[];
  title?: string;
};

export type CreateSeasonResponse = {
  postId: number;
  post: SeasonCard;
};

// Reactions
export type ReactionTargetType = 'POST' | 'TRACK';
export type ReactionType = 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY';

export type AddReactionBody = {
  targetType: ReactionTargetType;
  targetId: number;
  reactionType: ReactionType;
};

export type AddReactionResponse = {
  success: true;
  targetType: ReactionTargetType;
  targetId: number;
  reactions: ReactionsSummary;
};

export type RemoveReactionBody = {
  targetType: ReactionTargetType;
  targetId: number;
};

export type RemoveReactionResponse = {
  success: true;
  targetType: ReactionTargetType;
  targetId: number;
  reactions: ReactionsSummary;
};

export type GetReactionsResponse = {
  targetType: ReactionTargetType;
  targetId: number;
  reactions: ReactionsSummary;
};

// Spotify Actions
export type SaveTrackBody = { spotifyTrackId: string };
export type SaveTrackResponse = { success: true };

export type AddToPlaylistBody = {
  spotifyPlaylistId: string;
  spotifyTrackIds: string[];
};
export type AddToPlaylistResponse = { success: true };

export type CreatePlaylistBody = {
  name: string;
  description?: string;
  spotifyTrackIds: string[];
};
export type CreatePlaylistResponse = {
  success: true;
  playlistId: string;
};

export type SpotifyPlaylistSummary = {
  id: string;
  name: string;
  trackCount: number;
  isOwner: boolean;
};

export type GetMyPlaylistsResponse = {
  playlists: SpotifyPlaylistSummary[];
};

// Snippets
export type GetTrackSnippetResponse = {
  track: TrackSummary;
};

// Comments
export type Comment = {
  id: number;
  postId: number;
  author: UserSummary;
  content: string;
  createdAt: string;
};

export type CreateCommentBody = {
  postId: number;
  content: string;
};

export type CreateCommentResponse = {
  comment: Comment;
};

export type GetCommentsResponse = {
  comments: Comment[];
  total: number;
};

export type DeleteCommentResponse = {
  success: true;
};

