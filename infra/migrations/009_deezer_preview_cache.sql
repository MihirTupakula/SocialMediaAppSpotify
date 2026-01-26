-- Migration: Add Deezer preview URL cache column
-- Purpose: Store Deezer MP3 preview URLs as fallback when iTunes returns M4P (protected)
-- 
-- iTunes preview URLs sometimes return M4P (DRM-protected) format which AVFoundation cannot play.
-- Deezer previews are always MP3 and highly reliable.
-- This column caches Deezer preview URLs to avoid repeated API lookups.

-- Add Deezer preview URL cache column
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS deezer_preview_url TEXT;

-- Add comment for documentation
COMMENT ON COLUMN tracks.deezer_preview_url IS 'Cached Deezer preview URL (MP3) - fallback when iTunes returns M4P protected format';

-- Index for tracks without Deezer preview (for background jobs that pre-fetch)
CREATE INDEX IF NOT EXISTS idx_tracks_no_deezer_preview 
ON tracks(id) 
WHERE deezer_preview_url IS NULL AND itunes_track_id IS NOT NULL;

-- Add index for faster Deezer preview lookups
CREATE INDEX IF NOT EXISTS idx_tracks_deezer_preview 
ON tracks(id) 
WHERE deezer_preview_url IS NOT NULL;

