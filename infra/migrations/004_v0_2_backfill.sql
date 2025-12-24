-- Migration: 004_v0_2_backfill.sql
-- Description: Backfill data from v0.1 schema to v0.2 schema
-- Date: 2025-12-22
-- Safe: YES (only inserts/updates, does not delete old data)
-- Note: Run this AFTER 003_v0_2_create_tables.sql

-- =============================================================================
-- PREFLIGHT CHECKS
-- =============================================================================

DO $$
BEGIN
    -- Verify new tables exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                   WHERE table_schema = 'public' AND table_name = 'sotd_posts') THEN
        RAISE EXCEPTION 'Table sotd_posts does not exist. Run 003_v0_2_create_tables.sql first.';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                   WHERE table_schema = 'public' AND table_name = 'listening_events') THEN
        RAISE EXCEPTION 'Table listening_events does not exist. Run 003_v0_2_create_tables.sql first.';
    END IF;
    
    RAISE NOTICE 'Preflight checks passed. Beginning backfill...';
END $$;

-- =============================================================================
-- STEP 1: BACKFILL TRACKS (if needed)
-- =============================================================================

-- Ensure all spotify_track_ids from old posts exist in tracks table
-- This step handles cases where tracks might be missing

DO $$
DECLARE
    missing_tracks INTEGER := 0;
BEGIN
    -- Check if posts table exists (it might not in fresh installs)
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'posts') THEN
        
        -- Insert missing tracks from SOTD posts
        -- Note: Dynamically checks for updated_at column
        INSERT INTO public.tracks (
            spotify_track_id,
            name,
            artist_name,
            album_name,
            album_art_url,
            preview_url,
            duration_ms,
            created_at
        )
        SELECT DISTINCT
            p.payload->>'spotifyTrackId' AS spotify_track_id,
            COALESCE(p.payload->>'trackName', 'Unknown Track') AS name,
            COALESCE(p.payload->>'artistName', 'Unknown Artist') AS artist_name,
            p.payload->>'albumName' AS album_name,
            p.payload->>'albumArtUrl' AS album_art_url,
            p.payload->>'previewUrl' AS preview_url,
            (p.payload->>'durationMs')::INTEGER AS duration_ms,
            now() AS created_at
        FROM public.posts p
        WHERE p.type = 'SOTD'
        AND p.payload->>'spotifyTrackId' IS NOT NULL
        AND NOT EXISTS (
            SELECT 1 FROM public.tracks t 
            WHERE t.spotify_track_id = p.payload->>'spotifyTrackId'
        )
        ON CONFLICT (spotify_track_id) DO NOTHING;
        
        GET DIAGNOSTICS missing_tracks = ROW_COUNT;
        RAISE NOTICE 'Backfilled % missing tracks from posts', missing_tracks;
    ELSE
        RAISE NOTICE 'No posts table found, skipping track backfill';
    END IF;
END $$;

-- =============================================================================
-- STEP 2: BACKFILL SOTD POSTS
-- =============================================================================

DO $$
DECLARE
    sotd_count INTEGER := 0;
BEGIN
    -- Check if posts table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'posts') THEN
        
        -- Migrate SOTD posts from old posts table
        INSERT INTO public.sotd_posts (
            user_id,
            track_id,
            caption,
            post_date,
            created_at,
            updated_at
        )
        SELECT 
            p.user_id,
            t.id AS track_id,
            p.payload->>'caption' AS caption,
            (p.created_at AT TIME ZONE 'utc')::date AS post_date,
            p.created_at,
            p.updated_at
        FROM public.posts p
        INNER JOIN public.tracks t ON t.spotify_track_id = p.payload->>'spotifyTrackId'
        WHERE p.type = 'SOTD'
        AND p.payload->>'spotifyTrackId' IS NOT NULL
        ON CONFLICT (user_id, post_date) DO UPDATE SET
            track_id = EXCLUDED.track_id,
            caption = EXCLUDED.caption,
            updated_at = EXCLUDED.updated_at
        WHERE public.sotd_posts.updated_at < EXCLUDED.updated_at;
        
        GET DIAGNOSTICS sotd_count = ROW_COUNT;
        RAISE NOTICE 'Migrated % SOTD posts', sotd_count;
    ELSE
        RAISE NOTICE 'No posts table found, skipping SOTD backfill';
    END IF;
END $$;

-- =============================================================================
-- STEP 3: BACKFILL LISTENING EVENTS
-- =============================================================================

DO $$
DECLARE
    listening_count INTEGER := 0;
BEGIN
    -- Check if now_playing_snapshots table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'now_playing_snapshots') THEN
        
        -- Migrate listening events from now_playing_snapshots
        INSERT INTO public.listening_events (
            user_id,
            track_id,
            event_type,
            played_at,
            context,
            created_at
        )
        SELECT 
            nps.user_id,
            nps.track_id,
            CASE 
                WHEN nps.source = 'CURRENT' THEN 'CURRENT'::listening_event_type
                ELSE 'RECENT'::listening_event_type
            END AS event_type,
            nps.played_at,
            jsonb_build_object(
                'source', nps.source
            ) AS context,
            nps.created_at
        FROM public.now_playing_snapshots nps
        WHERE nps.track_id IS NOT NULL
        ON CONFLICT DO NOTHING;
        
        GET DIAGNOSTICS listening_count = ROW_COUNT;
        RAISE NOTICE 'Migrated % listening events', listening_count;
    ELSE
        RAISE NOTICE 'No now_playing_snapshots table found, skipping listening events backfill';
    END IF;
END $$;

-- =============================================================================
-- STEP 4: BACKFILL EXPLORE ITEMS (Optional - can be generated on demand)
-- =============================================================================

-- Note: This is optional. The backend can create explore_items on-demand.
-- Uncomment this section if you want to pre-generate explore items for existing users.

/*
DO $$
DECLARE
    items_count INTEGER := 0;
BEGIN
    -- Create explore items for recent SOTD posts (last 7 days)
    INSERT INTO public.explore_items (
        viewer_user_id,
        type,
        source_user_id,
        track_id,
        sotd_post_id,
        reason_code,
        created_at
    )
    SELECT DISTINCT
        f.user_id AS viewer_user_id,
        'FRIEND_SOTD'::explore_item_type AS type,
        sp.user_id AS source_user_id,
        sp.track_id,
        sp.id AS sotd_post_id,
        'friend_posted_sotd' AS reason_code,
        sp.created_at
    FROM public.sotd_posts sp
    INNER JOIN public.friendships f ON (
        (f.user_id = sp.user_id OR f.friend_id = sp.user_id)
        AND f.status = 'ACCEPTED'
    )
    WHERE sp.post_date >= (CURRENT_DATE - INTERVAL '7 days')
    AND f.user_id != sp.user_id  -- Don't show own posts
    ON CONFLICT DO NOTHING;
    
    GET DIAGNOSTICS items_count = ROW_COUNT;
    RAISE NOTICE 'Pre-generated % explore items for SOTD posts', items_count;
END $$;
*/

-- =============================================================================
-- STEP 5: MIGRATE REACTIONS (LEGACY - OPTIONAL)
-- =============================================================================

-- Strategy: Keep old reactions as-is (Option A from requirements)
-- The old reactions table remains for historical data but is not used by v0.2
-- New frontend writes only to reactions_v2

DO $$
BEGIN
    -- Add deprecation comment to old reactions table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'reactions') THEN
        COMMENT ON TABLE public.reactions IS 
            '[DEPRECATED v0.2] Old reactions table. Use reactions_v2 for new data. Kept for historical reference.';
        RAISE NOTICE 'Marked old reactions table as deprecated';
    END IF;
END $$;

-- =============================================================================
-- STEP 6: DATA INTEGRITY CHECKS
-- =============================================================================

DO $$
DECLARE
    sotd_count INTEGER;
    listening_count INTEGER;
    orphan_count INTEGER;
BEGIN
    -- Count migrated data
    SELECT COUNT(*) INTO sotd_count FROM public.sotd_posts;
    SELECT COUNT(*) INTO listening_count FROM public.listening_events;
    
    -- Check for orphaned references
    SELECT COUNT(*) INTO orphan_count
    FROM public.sotd_posts sp
    WHERE NOT EXISTS (SELECT 1 FROM public.tracks t WHERE t.id = sp.track_id);
    
    RAISE NOTICE '=== Migration Summary ===';
    RAISE NOTICE 'SOTD Posts: %', sotd_count;
    RAISE NOTICE 'Listening Events: %', listening_count;
    RAISE NOTICE 'Orphaned SOTD Posts: %', orphan_count;
    
    IF orphan_count > 0 THEN
        RAISE WARNING 'Found % orphaned SOTD posts with invalid track references', orphan_count;
    END IF;
END $$;

-- =============================================================================
-- STEP 7: CREATE HELPER VIEWS (OPTIONAL)
-- =============================================================================

-- View: Latest SOTD per user
CREATE OR REPLACE VIEW public.v_latest_sotd AS
SELECT DISTINCT ON (user_id)
    sp.id,
    sp.user_id,
    sp.track_id,
    sp.caption,
    sp.post_date,
    sp.created_at,
    t.name AS track_name,
    t.artist_name,
    t.album_art_url
FROM public.sotd_posts sp
INNER JOIN public.tracks t ON t.id = sp.track_id
ORDER BY user_id, post_date DESC, created_at DESC;

COMMENT ON VIEW public.v_latest_sotd IS 
    'v0.2: Latest SOTD post per user with track details';

-- View: Recent listening activity
CREATE OR REPLACE VIEW public.v_recent_listening AS
SELECT 
    le.id,
    le.user_id,
    le.track_id,
    le.event_type,
    le.played_at,
    t.name AS track_name,
    t.artist_name,
    t.album_art_url
FROM public.listening_events le
INNER JOIN public.tracks t ON t.id = le.track_id
WHERE le.played_at >= (now() - INTERVAL '24 hours')
ORDER BY le.played_at DESC;

COMMENT ON VIEW public.v_recent_listening IS 
    'v0.2: Recent listening events (last 24h) with track details';

-- =============================================================================
-- BACKFILL COMPLETE
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '=================================';
    RAISE NOTICE 'Migration 004_v0_2_backfill.sql completed successfully';
    RAISE NOTICE 'Old tables preserved for reference';
    RAISE NOTICE 'Backend should now use v0.2 tables';
    RAISE NOTICE '=================================';
END $$;

