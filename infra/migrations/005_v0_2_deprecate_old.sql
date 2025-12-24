-- Migration: 005_v0_2_deprecate_old.sql
-- Description: Mark old v0.1 tables as deprecated (do not drop yet)
-- Date: 2025-12-22
-- Safe: YES (only adds comments and constraints, does not delete data)
-- Note: Run this AFTER 003_v0_2_create_tables.sql and 004_v0_2_backfill.sql

-- =============================================================================
-- DEPRECATION STRATEGY
-- =============================================================================
-- 1. Mark tables as deprecated with comments
-- 2. Keep tables read-only where possible
-- 3. Do NOT drop tables yet (keep for 2-4 weeks minimum)
-- 4. A future migration (006_v0_2_cleanup.sql) will drop tables after verification

-- =============================================================================
-- STEP 1: MARK OLD TABLES AS DEPRECATED
-- =============================================================================

DO $$
BEGIN
    -- Deprecate posts table
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'posts') THEN
        COMMENT ON TABLE public.posts IS 
            '[DEPRECATED v0.2 - 2025-12-22] Old posts table. Migrated to sotd_posts. Do not insert new rows. Will be dropped in future migration.';
        RAISE NOTICE 'Marked posts table as DEPRECATED';
    END IF;

    -- Deprecate now_playing_snapshots table
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'now_playing_snapshots') THEN
        COMMENT ON TABLE public.now_playing_snapshots IS 
            '[DEPRECATED v0.2 - 2025-12-22] Old now playing snapshots. Migrated to listening_events. Do not insert new rows. Will be dropped in future migration.';
        RAISE NOTICE 'Marked now_playing_snapshots table as DEPRECATED';
    END IF;

    -- Deprecate reactions table
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'reactions') THEN
        COMMENT ON TABLE public.reactions IS 
            '[DEPRECATED v0.2 - 2025-12-22] Old reactions table. Use reactions_v2 for new data. Historical data kept for reference. Will be dropped in future migration.';
        RAISE NOTICE 'Marked reactions table as DEPRECATED';
    END IF;

    -- Deprecate games tables if they exist
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'daily_games') THEN
        COMMENT ON TABLE public.daily_games IS 
            '[DEPRECATED v0.2 - 2025-12-22] Games feature removed in iPod wheel MVP. Will be dropped in future migration.';
        RAISE NOTICE 'Marked daily_games table as DEPRECATED';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' AND table_name = 'game_results') THEN
        COMMENT ON TABLE public.game_results IS 
            '[DEPRECATED v0.2 - 2025-12-22] Games feature removed in iPod wheel MVP. Will be dropped in future migration.';
        RAISE NOTICE 'Marked game_results table as DEPRECATED';
    END IF;
END $$;

-- =============================================================================
-- STEP 2: CREATE DEPRECATION TRACKING TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.schema_migrations_log (
    id BIGSERIAL PRIMARY KEY,
    migration_name TEXT NOT NULL,
    migration_type TEXT NOT NULL, -- 'CREATE', 'BACKFILL', 'DEPRECATE', 'CLEANUP'
    executed_at TIMESTAMPTZ DEFAULT now(),
    notes TEXT
);

COMMENT ON TABLE public.schema_migrations_log IS 
    'Log of schema migrations for tracking and rollback purposes';

-- Log this migration
INSERT INTO public.schema_migrations_log (migration_name, migration_type, notes)
VALUES 
    ('003_v0_2_create_tables.sql', 'CREATE', 'Created new v0.2 schema tables'),
    ('004_v0_2_backfill.sql', 'BACKFILL', 'Backfilled data from v0.1 to v0.2'),
    ('005_v0_2_deprecate_old.sql', 'DEPRECATE', 'Marked old v0.1 tables as deprecated')
ON CONFLICT DO NOTHING;

-- =============================================================================
-- STEP 3: CREATE HELPER FUNCTION TO PREVENT WRITES TO OLD TABLES
-- =============================================================================

-- Function to block inserts to deprecated tables
CREATE OR REPLACE FUNCTION prevent_deprecated_table_writes()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Table % is deprecated. Use v0.2 tables instead.', TG_TABLE_NAME
        USING HINT = 'Check schema documentation for v0.2 table mappings';
END;
$$ LANGUAGE plpgsql;

-- Note: Uncomment these triggers once you've verified the backend is using v0.2 tables
-- This will prevent accidental writes to old tables

/*
-- Trigger to prevent new posts (but allow updates/deletes for cleanup)
CREATE TRIGGER prevent_posts_inserts
    BEFORE INSERT ON public.posts
    FOR EACH ROW
    EXECUTE FUNCTION prevent_deprecated_table_writes();

-- Trigger to prevent new now_playing_snapshots
CREATE TRIGGER prevent_now_playing_inserts
    BEFORE INSERT ON public.now_playing_snapshots
    FOR EACH ROW
    EXECUTE FUNCTION prevent_deprecated_table_writes();

-- Trigger to prevent new old-style reactions
CREATE TRIGGER prevent_reactions_inserts
    BEFORE INSERT ON public.reactions
    FOR EACH ROW
    EXECUTE FUNCTION prevent_deprecated_table_writes();
*/

-- =============================================================================
-- STEP 4: CREATE MIGRATION VERIFICATION QUERIES
-- =============================================================================

-- View to compare old vs new data counts
CREATE OR REPLACE VIEW public.v_migration_verification AS
WITH old_counts AS (
    SELECT 
        (SELECT COUNT(*) FROM public.posts WHERE type = 'SOTD') AS old_sotd_count,
        (SELECT COUNT(*) FROM public.now_playing_snapshots) AS old_listening_count,
        (SELECT COUNT(*) FROM public.reactions WHERE target_type = 'POST') AS old_post_reactions
),
new_counts AS (
    SELECT 
        (SELECT COUNT(*) FROM public.sotd_posts) AS new_sotd_count,
        (SELECT COUNT(*) FROM public.listening_events) AS new_listening_count,
        (SELECT COUNT(*) FROM public.reactions_v2) AS new_reactions_count
)
SELECT 
    'SOTD Posts' AS entity,
    old_sotd_count AS old_count,
    new_sotd_count AS new_count,
    (new_sotd_count::FLOAT / NULLIF(old_sotd_count, 0) * 100)::NUMERIC(5,2) AS migration_pct
FROM old_counts, new_counts
UNION ALL
SELECT 
    'Listening Events' AS entity,
    old_listening_count AS old_count,
    new_listening_count AS new_count,
    (new_listening_count::FLOAT / NULLIF(old_listening_count, 0) * 100)::NUMERIC(5,2) AS migration_pct
FROM old_counts, new_counts
UNION ALL
SELECT 
    'Reactions' AS entity,
    old_post_reactions AS old_count,
    new_reactions_count AS new_count,
    (new_reactions_count::FLOAT / NULLIF(old_post_reactions, 0) * 100)::NUMERIC(5,2) AS migration_pct
FROM old_counts, new_counts;

COMMENT ON VIEW public.v_migration_verification IS 
    'Compare data counts between old and new tables to verify migration';

-- =============================================================================
-- STEP 5: UPDATE ENUM DEPRECATION
-- =============================================================================

DO $$
BEGIN
    -- Note: Can't add comments to enums in PostgreSQL, so we document here
    
    -- Deprecated enums (do not drop yet, old tables still reference them):
    -- - post_type ('SOTD', 'SEASON')
    -- - reaction_target_type ('POST', 'TRACK')
    -- - reaction_type ('LIKE', 'FIRE', 'WOW', 'FUNNY')
    
    -- New enums in v0.2:
    -- - listening_event_type ('CURRENT', 'RECENT')
    -- - explore_item_type ('FRIEND_CURRENT', 'FRIEND_RECENT', 'FRIEND_SOTD', 'TRENDING')
    -- - reaction_type_v2 ('LIKE', 'FIRE', 'FUNNY')
    -- - spotify_save_destination_type ('LIKED', 'PLAYLIST')
    
    RAISE NOTICE 'Enum deprecation documented in migration log';
END $$;

-- =============================================================================
-- STEP 6: BACKEND MIGRATION CHECKLIST
-- =============================================================================

-- Create a table to track backend migration status
CREATE TABLE IF NOT EXISTS public.backend_migration_checklist (
    id SERIAL PRIMARY KEY,
    service_name TEXT NOT NULL,
    endpoint_or_function TEXT NOT NULL,
    old_table TEXT,
    new_table TEXT,
    migration_status TEXT DEFAULT 'PENDING', -- PENDING, IN_PROGRESS, COMPLETED
    verified_at TIMESTAMPTZ,
    notes TEXT,
    UNIQUE(service_name, endpoint_or_function)
);

COMMENT ON TABLE public.backend_migration_checklist IS 
    'Track backend code migration from v0.1 to v0.2 tables';

-- Insert checklist items for backend migration
INSERT INTO public.backend_migration_checklist 
    (service_name, endpoint_or_function, old_table, new_table, notes)
VALUES
    ('explore', 'GET /api/explore/rotation', 'posts, now_playing_snapshots', 'sotd_posts, listening_events, explore_items', 'Main explore wheel endpoint'),
    ('posts', 'POST /api/posts/sotd', 'posts', 'sotd_posts', 'Create SOTD post'),
    ('reactions', 'POST /api/reactions', 'reactions', 'reactions_v2', 'Add reaction'),
    ('reactions', 'DELETE /api/reactions', 'reactions', 'reactions_v2', 'Remove reaction'),
    ('reactions', 'GET /api/reactions/:id', 'reactions', 'reactions_v2', 'Get reaction summary'),
    ('spotify', 'POST /api/spotify/save', NULL, 'spotify_save_actions', 'Save track to Spotify'),
    ('spotify', 'GET /api/spotify/playlists', NULL, 'spotify_playlists_cache', 'Get user playlists'),
    ('listening', 'POST /api/listening/sync', 'now_playing_snapshots', 'listening_events', 'Sync listening activity')
ON CONFLICT (service_name, endpoint_or_function) DO NOTHING;

-- =============================================================================
-- STEP 7: CREATE ROLLBACK HELPER (Emergency Use Only)
-- =============================================================================

-- Function to disable v0.2 tables in case of emergency rollback
CREATE OR REPLACE FUNCTION emergency_rollback_to_v01()
RETURNS TEXT AS $$
BEGIN
    -- Rename v0.2 tables to _backup suffix
    ALTER TABLE IF EXISTS public.sotd_posts RENAME TO sotd_posts_backup;
    ALTER TABLE IF EXISTS public.listening_events RENAME TO listening_events_backup;
    ALTER TABLE IF EXISTS public.explore_items RENAME TO explore_items_backup;
    ALTER TABLE IF EXISTS public.reactions_v2 RENAME TO reactions_v2_backup;
    ALTER TABLE IF EXISTS public.spotify_save_actions RENAME TO spotify_save_actions_backup;
    ALTER TABLE IF EXISTS public.spotify_playlists_cache RENAME TO spotify_playlists_cache_backup;
    
    RETURN 'Emergency rollback completed. v0.2 tables renamed with _backup suffix. v0.1 tables active.';
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION emergency_rollback_to_v01() IS 
    '[EMERGENCY ONLY] Rollback to v0.1 schema by renaming v0.2 tables. Use only if critical production issue.';

-- =============================================================================
-- DEPRECATION COMPLETE
-- =============================================================================

DO $$
DECLARE
    deprecated_tables TEXT[];
BEGIN
    -- List deprecated tables
    SELECT ARRAY_AGG(table_name) INTO deprecated_tables
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND obj_description(('public.' || table_name)::regclass, 'pg_class') LIKE '[DEPRECATED%';
    
    RAISE NOTICE '=================================';
    RAISE NOTICE 'Migration 005_v0_2_deprecate_old.sql completed successfully';
    RAISE NOTICE 'Deprecated tables: %', deprecated_tables;
    RAISE NOTICE 'Old tables preserved and marked deprecated';
    RAISE NOTICE 'Backend should migrate to v0.2 tables';
    RAISE NOTICE 'Run verification query: SELECT * FROM v_migration_verification;';
    RAISE NOTICE '=================================';
END $$;

-- =============================================================================
-- HELPFUL VERIFICATION QUERIES
-- =============================================================================

-- Query to check migration status
-- SELECT * FROM public.v_migration_verification;

-- Query to check backend migration progress
-- SELECT * FROM public.backend_migration_checklist ORDER BY service_name, endpoint_or_function;

-- Query to check deprecated tables
-- SELECT 
--     table_name,
--     obj_description(('public.' || table_name)::regclass, 'pg_class') AS comment
-- FROM information_schema.tables
-- WHERE table_schema = 'public'
-- AND obj_description(('public.' || table_name)::regclass, 'pg_class') LIKE '[DEPRECATED%';

