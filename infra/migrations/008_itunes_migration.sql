-- Migration: 008_itunes_migration.sql
-- Description: Add iTunes fields to tracks table for iTunes Search API migration
-- Date: 2026-01-22
-- Safe: YES (only adds columns and index, does not modify existing data)

-- =============================================================================
-- STEP 1: ADD iTunes COLUMNS TO tracks TABLE
-- =============================================================================

-- Add iTunes track ID (from iTunes Search API)
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS itunes_track_id VARCHAR(255);

-- Add iTunes preview URL (30-second AAC/M4A snippet)
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS itunes_preview_url TEXT;

-- Add iTunes artwork URL (higher resolution than Spotify in many cases)
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS itunes_artwork_url TEXT;

-- =============================================================================
-- STEP 2: CREATE INDEX FOR iTunes LOOKUPS
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_tracks_itunes_track_id ON tracks(itunes_track_id);

-- =============================================================================
-- STEP 3: ADD COMMENTS
-- =============================================================================

COMMENT ON COLUMN tracks.itunes_track_id IS 'iTunes trackId from iTunes Search API';
COMMENT ON COLUMN tracks.itunes_preview_url IS 'iTunes 30-second AAC preview URL';
COMMENT ON COLUMN tracks.itunes_artwork_url IS 'iTunes artwork URL (artworkUrl100 or higher res)';

-- =============================================================================
-- NOTE: The following columns are deprecated but kept for backward compatibility:
-- - preview_url: Was Deezer MP3 preview, now replaced by itunes_preview_url
-- - spotify_track_id: KEPT for "Save to Spotify" and playlist features
-- =============================================================================

