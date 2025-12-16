# API Routes Documentation

All API routes are prefixed with `/api` and require authentication (Bearer token in Authorization header).

## Explore

### GET /api/explore/stories
Returns friend stories with listening history.

**Response:** `GetExploreStoriesResponse`
```typescript
{
  stories: FriendStory[]
}
```

### GET /api/explore/feed
Returns feed cards (SOTD, Season, Trending, Breaking Out, Game Highlight).

**Response:** `GetExploreFeedResponse`
```typescript
{
  cards: ExploreCard[]
}
```

## Posts

### POST /api/posts/sotd
Create a Song of the Day post.

**Body:** `CreateSOTDBody`
```typescript
{
  spotifyTrackId: string;
  caption?: string;
}
```

**Response:** `CreateSOTDResponse`
```typescript
{
  postId: number;
  post: SOTDCard;
}
```

### POST /api/posts/season
Create a Season bundle post.

**Body:** `CreateSeasonBody`
```typescript
{
  spotifyTrackIds: string[];
  title?: string;
}
```

**Response:** `CreateSeasonResponse`
```typescript
{
  postId: number;
  post: SeasonCard;
}
```

## Reactions

### POST /api/reactions/add
Add a reaction to a post or track.

**Body:** `AddReactionBody`
```typescript
{
  targetType: 'POST' | 'TRACK';
  targetId: number;
  reactionType: 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY';
}
```

**Response:** `AddReactionResponse`
```typescript
{
  success: true;
  targetType: ReactionTargetType;
  targetId: number;
  reactions: ReactionsSummary;
}
```

### POST /api/reactions/remove
Remove a reaction from a post or track.

**Body:** `RemoveReactionBody`
```typescript
{
  targetType: 'POST' | 'TRACK';
  targetId: number;
}
```

**Response:** `RemoveReactionResponse`
```typescript
{
  success: true;
  targetType: ReactionTargetType;
  targetId: number;
  reactions: ReactionsSummary;
}
```

### GET /api/reactions/:targetType/:targetId
Get reactions for a post or track.

**Response:** `GetReactionsResponse`
```typescript
{
  targetType: ReactionTargetType;
  targetId: number;
  reactions: ReactionsSummary;
}
```

## Spotify Actions

### POST /api/spotify/save-track
Save a track to user's Liked Songs.

**Body:** `SaveTrackBody`
```typescript
{
  spotifyTrackId: string;
}
```

**Response:** `SaveTrackResponse`
```typescript
{
  success: true;
}
```

### POST /api/spotify/add-to-playlist
Add tracks to a playlist.

**Body:** `AddToPlaylistBody`
```typescript
{
  spotifyPlaylistId: string;
  spotifyTrackIds: string[];
}
```

**Response:** `AddToPlaylistResponse`
```typescript
{
  success: true;
}
```

### POST /api/spotify/create-playlist
Create a new playlist.

**Body:** `CreatePlaylistBody`
```typescript
{
  name: string;
  description?: string;
  spotifyTrackIds: string[];
}
```

**Response:** `CreatePlaylistResponse`
```typescript
{
  success: true;
  playlistId: string;
}
```

### GET /api/spotify/me/playlists
Get user's playlists.

**Response:** `GetMyPlaylistsResponse`
```typescript
{
  playlists: SpotifyPlaylistSummary[];
}
```

## Track Snippets

### GET /api/track/snippet/:trackId
Get track snippet information.

**Response:** `GetTrackSnippetResponse`
```typescript
{
  track: TrackSummary;
}
```

## Types

All types are defined in `/shared/types/api.ts` and can be imported from `@shared/types/api` in both backend and frontend.

