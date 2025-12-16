-- 1.1 Enums
create type post_type as enum ('SOTD', 'SEASON');

create type reaction_type as enum ('LIKE', 'FIRE', 'WOW', 'FUNNY');

create type reaction_target_type as enum ('POST', 'TRACK');

-- 1.2 users
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  username text unique,
  avatar_url text,
  created_at timestamptz default now()
);

-- 1.3 spotify_accounts
create table if not exists public.spotify_accounts (
  id bigserial primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  spotify_user_id text not null unique,
  access_token text not null,
  refresh_token text not null,
  scope text,
  expires_at timestamptz not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_spotify_accounts_user_id
  on public.spotify_accounts (user_id);

-- 1.4 friendships
create table if not exists public.friendships (
  id bigserial primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  friend_user_id uuid not null references public.users (id) on delete cascade,
  status text not null default 'ACCEPTED',
  created_at timestamptz default now(),
  unique (user_id, friend_user_id)
);

create index if not exists idx_friendships_user_id
  on public.friendships (user_id);

create index if not exists idx_friendships_friend_user_id
  on public.friendships (friend_user_id);

-- 1.5 tracks
create table if not exists public.tracks (
  id bigserial primary key,
  spotify_track_id text not null unique,
  name text not null,
  artist_name text not null,
  album_name text,
  album_art_url text,
  duration_ms integer,
  preview_url text,
  highlight_start_ms integer,
  created_at timestamptz default now()
);

create index if not exists idx_tracks_spotify_track_id
  on public.tracks (spotify_track_id);

-- 1.6 posts (SOTD + Season bundles)
create table if not exists public.posts (
  id bigserial primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  type post_type not null,
  payload jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_posts_user_created_at
  on public.posts (user_id, created_at desc);

create index if not exists idx_posts_type_created_at
  on public.posts (type, created_at desc);

-- 1.7 now_playing_snapshots
create table if not exists public.now_playing_snapshots (
  id bigserial primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  track_id bigint not null references public.tracks (id) on delete cascade,
  played_at timestamptz not null,
  source text not null default 'RECENT',
  created_at timestamptz default now()
);

create index if not exists idx_nps_user_played_at
  on public.now_playing_snapshots (user_id, played_at desc);

-- 1.8 reactions
create table if not exists public.reactions (
  id bigserial primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  target_type reaction_target_type not null,
  target_id bigint not null,
  reaction_type reaction_type not null,
  created_at timestamptz default now(),
  unique (user_id, target_type, target_id)
);

create index if not exists idx_reactions_target
  on public.reactions (target_type, target_id);

create index if not exists idx_reactions_user
  on public.reactions (user_id);

-- 1.9 games + game_results
create table if not exists public.games (
  id bigserial primary key,
  name text not null,
  config jsonb,
  created_at timestamptz default now()
);

create table if not exists public.game_results (
  id bigserial primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  game_id bigint not null references public.games (id) on delete cascade,
  was_correct boolean,
  played_at timestamptz not null default now()
);

