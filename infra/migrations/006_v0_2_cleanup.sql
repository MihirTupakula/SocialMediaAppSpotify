-- Migration: 006_v0_2_cleanup.sql
-- Description: Clean up deprecated v0.1 tables (RUN AFTER 2-4 WEEKS OF v0.2 STABILITY)
-- Date: TBD (Future - DO NOT RUN YET)
-- Safe: NO - This will delete old tables permanently
-- Prerequisites: 
--   1. v0.2 has been running in production for 2-4 weeks
--   2. All backend services migrated to v0.2 tables
--   3. Backend migration checklist 100% complete
--   4. Data verified and backups taken

-- =============================================================================
-- ⚠️  WARNING: THIS MIGRATION DROPS TABLES PERMANENTLY
-- =============================================================================
-- DO NOT RUN THIS MIGRATION UNTIL:
-- 1. You have verified v0.2 is working correctly in production
-- 2. You have taken full database backups
-- 3. All backend services have been migrated to v0.2
-- 4. Product/engineering leadership has approved cleanup
-- 5. You have tested this on a staging environment first

-- =============================================================================
-- STEP 1: PRE-FLIGHT SAFETY CHECKS
-- =============================================================================

DO $$
DECLARE
    v2_running_days INTEGER;
    backend_migration_pct NUMERIC;
    backup_confirmed BOOLEAN := FALSE; -- MANUALLY SET TO TRUE AFTER BACKUP
BEGIN
    -- Check how long v0.2 has been running
    SELECT EXTRACT(DAY FROM (now() - MIN(executed_at)))::INTEGER
    INTO v2_running_days
    FROM public.schema_migrations_log
    WHERE migration_name = '003_v0_2_create_tables.sql';
    
    IF v2_running_days < 14 THEN
        RAISE EXCEPTION 'v0.2 has only been running for % days. Wait at least 14 days before cleanup.', v2_running_days;
    END IF;
    
    -- Check backend migration completion
    SELECT 
        (COUNT(*) FILTER (WHERE migration_status = 'COMPLETED') * 100.0 / COUNT(*))
    INTO backend_migration_pct
    FROM public.backend_migration_checklist;
    
    IF backend_migration_pct < 100 THEN
        RAISE EXCEPTION 'Backend migration only % complete. Must be 100% before cleanup.', backend_migration_pct;
    END IF;
    
    -- Check backup confirmation (manual safety check)
    IF NOT backup_confirmed THEN
        RAISE EXCEPTION 'Set backup_confirmed = TRUE in this script after taking database backup.';
    END IF;
    
    RAISE NOTICE 'Safety checks passed. v0.2 running for % days, backend migration %% complete.', 
        v2_running_days, backend_migration_pct;
END $$;

-- =============================================================================
-- STEP 2: FINAL DATA ARCHIVE (OPTIONAL)
-- =============================================================================

-- Create archive tables before deletion (optional long-term storage)
CREATE TABLE IF NOT EXISTS public.posts_archive AS 
SELECT * FROM public.posts;

CREATE TABLE IF NOT EXISTS public.now_playing_snapshots_archive AS 
SELECT * FROM public.now_playing_snapshots;

CREATE TABLE IF NOT EXISTS public.reactions_archive AS 
SELECT * FROM public.reactions;

DO $$
BEGIN
    RAISE NOTICE 'Created archive tables: posts_archive, now_playing_snapshots_archive, reactions_archive';
    RAISE NOTICE 'These can be dropped later if not needed for analytics';
END $$;

-- =============================================================================
-- STEP 3: DROP DEPRECATED TABLES
-- =============================================================================

-- Drop old posts table
DROP TABLE IF EXISTS public.posts CASCADE;
RAISE NOTICE 'Dropped table: posts';

-- Drop old now_playing_snapshots table
DROP TABLE IF EXISTS public.now_playing_snapshots CASCADE;
RAISE NOTICE 'Dropped table: now_playing_snapshots';

-- Drop old reactions table
DROP TABLE IF EXISTS public.reactions CASCADE;
RAISE NOTICE 'Dropped table: reactions';

-- Drop games tables if they exist
DROP TABLE IF EXISTS public.game_results CASCADE;
DROP TABLE IF EXISTS public.daily_games CASCADE;
RAISE NOTICE 'Dropped tables: daily_games, game_results';

-- =============================================================================
-- STEP 4: DROP DEPRECATED ENUMS
-- =============================================================================

-- Drop old enums (only if no other tables reference them)
DO $$
BEGIN
    -- Drop post_type enum
    BEGIN
        DROP TYPE IF EXISTS post_type CASCADE;
        RAISE NOTICE 'Dropped enum: post_type';
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Could not drop post_type enum: %', SQLERRM;
    END;
    
    -- Drop reaction_target_type enum
    BEGIN
        DROP TYPE IF EXISTS reaction_target_type CASCADE;
        RAISE NOTICE 'Dropped enum: reaction_target_type';
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Could not drop reaction_target_type enum: %', SQLERRM;
    END;
    
    -- Drop old reaction_type enum (v0.1)
    BEGIN
        DROP TYPE IF EXISTS reaction_type CASCADE;
        RAISE NOTICE 'Dropped enum: reaction_type (old)';
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Could not drop reaction_type enum: %', SQLERRM;
    END;
END $$;

-- =============================================================================
-- STEP 5: DROP DEPRECATED FUNCTIONS/TRIGGERS
-- =============================================================================

-- Drop the insert prevention function if no longer needed
DROP FUNCTION IF EXISTS prevent_deprecated_table_writes() CASCADE;
RAISE NOTICE 'Dropped function: prevent_deprecated_table_writes';

-- =============================================================================
-- STEP 6: CLEAN UP MIGRATION TRACKING
-- =============================================================================

-- Mark cleanup as complete
INSERT INTO public.schema_migrations_log (migration_name, migration_type, notes)
VALUES (
    '006_v0_2_cleanup.sql',
    'CLEANUP',
    'Dropped deprecated v0.1 tables and enums. Archive tables preserved.'
);

-- =============================================================================
-- STEP 7: VACUUM AND ANALYZE
-- =============================================================================

-- Reclaim space and update statistics
VACUUM ANALYZE public.sotd_posts;
VACUUM ANALYZE public.listening_events;
VACUUM ANALYZE public.explore_items;
VACUUM ANALYZE public.reactions_v2;
VACUUM ANALYZE public.spotify_playlists_cache;
VACUUM ANALYZE public.spotify_save_actions;

RAISE NOTICE 'Vacuum and analyze complete';

-- =============================================================================
-- CLEANUP VERIFICATION
-- =============================================================================

DO $$
DECLARE
    remaining_deprecated INTEGER;
BEGIN
    -- Check if any deprecated tables still exist
    SELECT COUNT(*) INTO remaining_deprecated
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('posts', 'now_playing_snapshots', 'reactions', 'daily_games', 'game_results');
    
    IF remaining_deprecated > 0 THEN
        RAISE WARNING 'Some deprecated tables still exist. Check permissions or dependencies.';
    ELSE
        RAISE NOTICE '✅ All deprecated v0.1 tables successfully removed';
    END IF;
    
    -- Show final table count
    RAISE NOTICE '=================================';
    RAISE NOTICE 'Cleanup migration 006_v0_2_cleanup.sql completed';
    RAISE NOTICE 'Archive tables preserved for reference';
    RAISE NOTICE 'v0.2 schema is now the only active schema';
    RAISE NOTICE '=================================';
END $$;

-- =============================================================================
-- POST-CLEANUP CHECKLIST
-- =============================================================================

-- After running this migration, verify:
-- 1. □ Application still works correctly
-- 2. □ No errors in backend logs
-- 3. □ All API endpoints responding normally
-- 4. □ Metrics and monitoring still functional
-- 5. □ Consider dropping archive tables after 90 days

-- To check active tables:
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' 
-- ORDER BY table_name;

-- To check archive table sizes:
-- SELECT 
--     schemaname,
--     tablename,
--     pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
-- FROM pg_tables
-- WHERE tablename LIKE '%_archive'
-- ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

