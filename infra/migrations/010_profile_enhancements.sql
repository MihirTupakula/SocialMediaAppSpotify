-- Migration: Enhanced Profile System
-- Purpose: Add profile pictures, music stats caching, and privacy settings
-- Date: 2026-01-26

-- ============================================================================
-- 1. Profile Fields
-- ============================================================================

-- Add avatar source tracking
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_source TEXT DEFAULT 'default' 
  CHECK (avatar_source IN ('default', 'spotify', 'custom'));

-- Add profile update timestamp
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_updated_at TIMESTAMPTZ;

-- ============================================================================
-- 2. Music Statistics Caching
-- ============================================================================

-- Add music stats caching columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS top_artists_cache JSONB;
ALTER TABLE users ADD COLUMN IF NOT EXISTS top_tracks_cache JSONB;
ALTER TABLE users ADD COLUMN IF NOT EXISTS music_stats_updated_at TIMESTAMPTZ;

-- ============================================================================
-- 3. Privacy Settings
-- ============================================================================

-- Add profile visibility (rename privacy_level if it exists, or add new)
DO $$
BEGIN
  -- Check if privacy_level exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'privacy_level'
  ) THEN
    -- Rename privacy_level to profile_visibility if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'users' 
      AND column_name = 'profile_visibility'
    ) THEN
      ALTER TABLE users RENAME COLUMN privacy_level TO profile_visibility;
    END IF;
  ELSE
    -- Add profile_visibility if neither exists
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'users' 
      AND column_name = 'profile_visibility'
    ) THEN
      ALTER TABLE users ADD COLUMN profile_visibility TEXT DEFAULT 'public'
        CHECK (profile_visibility IN ('public', 'friends', 'private'));
    END IF;
  END IF;
END $$;

-- Ensure profile_visibility has correct default and constraint
ALTER TABLE users 
  ALTER COLUMN profile_visibility SET DEFAULT 'public';

-- Drop old constraint if exists and add new one
ALTER TABLE users 
  DROP CONSTRAINT IF EXISTS users_profile_visibility_check;

ALTER TABLE users 
  ADD CONSTRAINT users_profile_visibility_check 
    CHECK (profile_visibility IN ('public', 'friends', 'private'));

-- Add show_listening_stats flag
ALTER TABLE users ADD COLUMN IF NOT EXISTS show_listening_stats BOOLEAN DEFAULT true;

-- ============================================================================
-- 4. Indexes
-- ============================================================================

-- Index for username lookups (if not exists)
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE username IS NOT NULL;

-- Index for profile visibility queries
CREATE INDEX IF NOT EXISTS idx_users_profile_visibility ON users(profile_visibility);

-- ============================================================================
-- 5. Optional: Listening History Table (for detailed stats)
-- ============================================================================

CREATE TABLE IF NOT EXISTS listening_history (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  track_id INTEGER REFERENCES tracks(id),
  spotify_track_id TEXT,
  played_at TIMESTAMPTZ DEFAULT NOW(),
  play_duration_ms INTEGER, -- How long they listened
  source TEXT DEFAULT 'app' CHECK (source IN ('app', 'spotify_import')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for listening history
CREATE INDEX IF NOT EXISTS idx_listening_history_user_id ON listening_history(user_id);
CREATE INDEX IF NOT EXISTS idx_listening_history_played_at ON listening_history(played_at DESC);
CREATE INDEX IF NOT EXISTS idx_listening_history_user_played ON listening_history(user_id, played_at DESC);

-- ============================================================================
-- 6. Optional: Profile Views Table (for analytics)
-- ============================================================================

CREATE TABLE IF NOT EXISTS profile_views (
  id BIGSERIAL PRIMARY KEY,
  profile_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  viewer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  viewed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for counting views
CREATE INDEX IF NOT EXISTS idx_profile_views_profile_user ON profile_views(profile_user_id, viewed_at DESC);

-- ============================================================================
-- 7. Comments
-- ============================================================================

COMMENT ON COLUMN users.avatar_source IS 'Source of avatar: default, spotify, or custom upload';
COMMENT ON COLUMN users.top_artists_cache IS 'Cached top artists from Spotify API (JSONB array)';
COMMENT ON COLUMN users.top_tracks_cache IS 'Cached top tracks from Spotify API (JSONB array)';
COMMENT ON COLUMN users.music_stats_updated_at IS 'Timestamp when music stats were last fetched from Spotify';
COMMENT ON COLUMN users.profile_visibility IS 'Profile visibility: public, friends, or private';
COMMENT ON COLUMN users.show_listening_stats IS 'Whether to show listening statistics on profile';

