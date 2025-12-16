# Infrastructure

This directory contains database migrations and infrastructure configuration.

## Database Migrations

Run migrations in Supabase SQL Editor or via Supabase CLI:

```bash
supabase db push
```

Or manually copy and paste the SQL from `migrations/001_initial_schema.sql` into the Supabase SQL Editor.

## Schema Overview

- **users** - User profiles (extends Supabase auth.users)
- **spotify_accounts** - Links users to their Spotify accounts with OAuth tokens
- **tracks** - Cached Spotify track information
- **posts** - User posts sharing tracks
- **reactions** - User reactions to posts (like, fire, heart, save)
- **friendships** - User friendship relationships
- **now_playing_snapshots** - Historical now-playing data
- **game_results** - Game scores and results

## Row Level Security (RLS)

RLS is currently disabled for MVP. Enable it in production for security.

