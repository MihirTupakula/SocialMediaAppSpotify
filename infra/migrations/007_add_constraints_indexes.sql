-- Migration: 007_add_constraints_indexes.sql
-- Description: Add missing constraints and performance indexes for v0.2 schema
-- Date: December 23, 2024
-- Safe: YES - Adds constraints and indexes, doesn't modify data
-- Prerequisites: 
--   1. Migrations 003-005 completed (v0.2 tables exist)
--   2. No duplicate data that would violate constraints

-- =============================================================================
-- STEP 1: ADD MISSING CONSTRAINTS
-- =============================================================================

-- Prevent duplicate SOTD posts per user per day
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'sotd_posts_user_date_unique'
    ) THEN
        ALTER TABLE public.sotd_posts 
        ADD CONSTRAINT sotd_posts_user_date_unique 
        UNIQUE (user_id, post_date);
        RAISE NOTICE 'Added constraint: sotd_posts_user_date_unique';
    ELSE
        RAISE NOTICE 'Constraint sotd_posts_user_date_unique already exists';
    END IF;
END $$;

-- Enforce caption length (≤100 chars per PRD)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'sotd_posts_caption_length'
    ) THEN
        ALTER TABLE public.sotd_posts 
        ADD CONSTRAINT sotd_posts_caption_length 
        CHECK (caption IS NULL OR LENGTH(caption) <= 100);
        RAISE NOTICE 'Added constraint: sotd_posts_caption_length';
    ELSE
        RAISE NOTICE 'Constraint sotd_posts_caption_length already exists';
    END IF;
END $$;

-- One reaction per user per explore item
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'reactions_v2_user_item_unique'
    ) THEN
        ALTER TABLE public.reactions_v2 
        ADD CONSTRAINT reactions_v2_user_item_unique 
        UNIQUE (user_id, explore_item_id);
        RAISE NOTICE 'Added constraint: reactions_v2_user_item_unique';
    ELSE
        RAISE NOTICE 'Constraint reactions_v2_user_item_unique already exists';
    END IF;
END $$;

-- Add updated_at tracking for reactions
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'reactions_v2' 
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE public.reactions_v2 
        ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added column: reactions_v2.updated_at';
    ELSE
        RAISE NOTICE 'Column reactions_v2.updated_at already exists';
    END IF;
END $$;

-- =============================================================================
-- STEP 2: ADD PERFORMANCE INDEXES
-- =============================================================================

-- Explore feed query optimization (most critical)
CREATE INDEX IF NOT EXISTS idx_explore_items_viewer 
ON public.explore_items(viewer_user_id, created_at DESC);

-- Friend lookups (accepted friendships only)
CREATE INDEX IF NOT EXISTS idx_friendships_user 
ON public.friendships(user_id) 
WHERE status = 'ACCEPTED';

CREATE INDEX IF NOT EXISTS idx_friendships_friend 
ON public.friendships(friend_user_id) 
WHERE status = 'ACCEPTED';

-- SOTD queries
CREATE INDEX IF NOT EXISTS idx_sotd_posts_date 
ON public.sotd_posts(post_date DESC, user_id);

CREATE INDEX IF NOT EXISTS idx_sotd_posts_user 
ON public.sotd_posts(user_id, post_date DESC);

-- Listening activity queries
CREATE INDEX IF NOT EXISTS idx_listening_events_user_time 
ON public.listening_events(user_id, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_listening_sessions_active 
ON public.listening_sessions(user_id, is_currently_playing) 
WHERE is_currently_playing = true;

-- Track lookups
CREATE INDEX IF NOT EXISTS idx_tracks_spotify_id 
ON public.tracks(spotify_track_id);

-- Reactions queries
CREATE INDEX IF NOT EXISTS idx_reactions_v2_explore_item 
ON public.reactions_v2(explore_item_id);

CREATE INDEX IF NOT EXISTS idx_reactions_v2_user 
ON public.reactions_v2(user_id, created_at DESC);

-- Spotify save actions
CREATE INDEX IF NOT EXISTS idx_spotify_save_actions_user 
ON public.spotify_save_actions(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_spotify_save_actions_track 
ON public.spotify_save_actions(track_id, created_at DESC);

-- =============================================================================
-- STEP 3: LOG MIGRATION
-- =============================================================================

INSERT INTO public.schema_migrations_log (migration_name, migration_type, notes)
VALUES (
    '007_add_constraints_indexes.sql',
    'ENHANCEMENT',
    'Added missing constraints and performance indexes for v0.2 schema'
);

-- =============================================================================
-- VERIFICATION
-- =============================================================================

DO $$
DECLARE
    constraint_count INTEGER;
    index_count INTEGER;
BEGIN
    -- Count new constraints
    SELECT COUNT(*) INTO constraint_count
    FROM pg_constraint
    WHERE conname IN (
        'sotd_posts_user_date_unique',
        'sotd_posts_caption_length',
        'reactions_v2_user_item_unique'
    );
    
    -- Count new indexes
    SELECT COUNT(*) INTO index_count
    FROM pg_indexes
    WHERE indexname LIKE 'idx_%'
    AND schemaname = 'public';
    
    RAISE NOTICE '=================================';
    RAISE NOTICE 'Migration 007_add_constraints_indexes.sql completed';
    RAISE NOTICE 'Constraints added/verified: %', constraint_count;
    RAISE NOTICE 'Total indexes in public schema: %', index_count;
    RAISE NOTICE '=================================';
END $$;

