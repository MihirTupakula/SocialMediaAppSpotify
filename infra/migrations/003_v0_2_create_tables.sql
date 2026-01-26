-- Migration: 003_v0_2_create_tables.sql
-- Description: Create new schema for iPod wheel-based Explore MVP (v0.2)
-- Date: 2025-12-22
-- Safe: YES (only creates new tables, does not modify existing)

-- =============================================================================
-- STEP 1: CREATE NEW ENUMS
-- =============================================================================

-- Listening event type enum
DO $$ BEGIN
    CREATE TYPE listening_event_type AS ENUM ('CURRENT', 'RECENT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Explore item type enum
DO $$ BEGIN
    CREATE TYPE explore_item_type AS ENUM (
        'FRIEND_CURRENT',
        'FRIEND_RECENT', 
        'FRIEND_SOTD',
        'TRENDING'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Reaction type v2 enum (simplified to 3 types)
DO $$ BEGIN
    CREATE TYPE reaction_type_v2 AS ENUM ('LIKE', 'FIRE', 'FUNNY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Spotify save destination type enum
DO $$ BEGIN
    CREATE TYPE spotify_save_destination_type AS ENUM ('LIKED', 'PLAYLIST');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================================================
-- STEP 2: CREATE NEW TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Spotify Playlists Cache
-- Purpose: Cache user's Spotify playlists for save picker UI
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.spotify_playlists_cache (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    spotify_playlist_id TEXT NOT NULL,
    name TEXT NOT NULL,
    image_url TEXT,
    track_count INTEGER DEFAULT 0,
    is_owner BOOLEAN DEFAULT false,
    snapshot_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    
    -- Ensure one entry per user per playlist
    CONSTRAINT uq_spotify_playlists_cache_user_playlist 
        UNIQUE (user_id, spotify_playlist_id)
);

-- Indexes for spotify_playlists_cache
CREATE INDEX IF NOT EXISTS idx_spotify_playlists_cache_user 
    ON public.spotify_playlists_cache(user_id);

CREATE INDEX IF NOT EXISTS idx_spotify_playlists_cache_snapshot_at 
    ON public.spotify_playlists_cache(user_id, snapshot_at DESC);

COMMENT ON TABLE public.spotify_playlists_cache IS 
    'v0.2: Cached Spotify playlists for save picker functionality';

-- -----------------------------------------------------------------------------
-- 2. SOTD Posts
-- Purpose: One Song of the Day per user per day
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sotd_posts (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    track_id BIGINT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
    caption TEXT,
    post_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    
    -- Ensure only one SOTD per user per day
    CONSTRAINT uq_sotd_posts_user_date 
        UNIQUE (user_id, post_date)
);

-- Indexes for sotd_posts
CREATE INDEX IF NOT EXISTS idx_sotd_posts_date 
    ON public.sotd_posts(post_date DESC);

CREATE INDEX IF NOT EXISTS idx_sotd_posts_user_date 
    ON public.sotd_posts(user_id, post_date DESC);

CREATE INDEX IF NOT EXISTS idx_sotd_posts_track 
    ON public.sotd_posts(track_id);

CREATE INDEX IF NOT EXISTS idx_sotd_posts_created_at 
    ON public.sotd_posts(created_at DESC);

COMMENT ON TABLE public.sotd_posts IS 
    'v0.2: Song of the Day posts - one per user per day';

-- -----------------------------------------------------------------------------
-- 3. Listening Events
-- Purpose: Track current and recent listening activity
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.listening_events (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    track_id BIGINT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
    event_type listening_event_type NOT NULL,
    played_at TIMESTAMPTZ NOT NULL,
    context JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for listening_events
CREATE INDEX IF NOT EXISTS idx_listening_events_user_played_at 
    ON public.listening_events(user_id, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_listening_events_track_played_at 
    ON public.listening_events(track_id, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_listening_events_event_type 
    ON public.listening_events(event_type);

CREATE INDEX IF NOT EXISTS idx_listening_events_user_type_played_at 
    ON public.listening_events(user_id, event_type, played_at DESC);

COMMENT ON TABLE public.listening_events IS 
    'v0.2: Current and recent listening events for friend activity feed';

-- -----------------------------------------------------------------------------
-- 4. Explore Items
-- Purpose: Stable card IDs for reactions and info drawer context
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.explore_items (
    id BIGSERIAL PRIMARY KEY,
    viewer_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    type explore_item_type NOT NULL,
    source_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    track_id BIGINT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
    sotd_post_id BIGINT REFERENCES public.sotd_posts(id) ON DELETE CASCADE,
    listening_event_id BIGINT REFERENCES public.listening_events(id) ON DELETE SET NULL,
    reason_code TEXT,
    reason_payload JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    
    -- Ensure unique explore items per viewer context
    CONSTRAINT uq_explore_items_viewer_context 
        UNIQUE NULLS NOT DISTINCT (
            viewer_user_id, 
            type, 
            source_user_id, 
            track_id, 
            sotd_post_id, 
            listening_event_id
        )
);

-- Indexes for explore_items
CREATE INDEX IF NOT EXISTS idx_explore_items_viewer_created 
    ON public.explore_items(viewer_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_explore_items_viewer_type 
    ON public.explore_items(viewer_user_id, type);

CREATE INDEX IF NOT EXISTS idx_explore_items_track 
    ON public.explore_items(track_id);

CREATE INDEX IF NOT EXISTS idx_explore_items_source_user 
    ON public.explore_items(source_user_id) 
    WHERE source_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_explore_items_sotd_post 
    ON public.explore_items(sotd_post_id) 
    WHERE sotd_post_id IS NOT NULL;

COMMENT ON TABLE public.explore_items IS 
    'v0.2: Stable explore card IDs for reactions and context tracking';

-- -----------------------------------------------------------------------------
-- 5. Reactions v2
-- Purpose: Simplified reaction system targeting explore items
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reactions_v2 (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    explore_item_id BIGINT NOT NULL REFERENCES public.explore_items(id) ON DELETE CASCADE,
    reaction_type reaction_type_v2 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    
    -- One reaction per user per explore item
    CONSTRAINT uq_reactions_v2_user_item 
        UNIQUE (user_id, explore_item_id)
);

-- Indexes for reactions_v2
CREATE INDEX IF NOT EXISTS idx_reactions_v2_item 
    ON public.reactions_v2(explore_item_id);

CREATE INDEX IF NOT EXISTS idx_reactions_v2_user 
    ON public.reactions_v2(user_id);

CREATE INDEX IF NOT EXISTS idx_reactions_v2_item_type 
    ON public.reactions_v2(explore_item_id, reaction_type);

CREATE INDEX IF NOT EXISTS idx_reactions_v2_created_at 
    ON public.reactions_v2(created_at DESC);

COMMENT ON TABLE public.reactions_v2 IS 
    'v0.2: Simplified reactions system (LIKE, FIRE, FUNNY) targeting explore items';

-- -----------------------------------------------------------------------------
-- 6. Spotify Save Actions
-- Purpose: Log save/add to playlist actions for analytics
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.spotify_save_actions (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    track_id BIGINT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
    destination_type spotify_save_destination_type NOT NULL,
    spotify_playlist_id TEXT,
    explore_item_id BIGINT REFERENCES public.explore_items(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'SUCCESS',
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for spotify_save_actions
CREATE INDEX IF NOT EXISTS idx_spotify_save_actions_user_time 
    ON public.spotify_save_actions(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_spotify_save_actions_track_time 
    ON public.spotify_save_actions(track_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_spotify_save_actions_explore_item 
    ON public.spotify_save_actions(explore_item_id) 
    WHERE explore_item_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_spotify_save_actions_status 
    ON public.spotify_save_actions(status, created_at DESC);

COMMENT ON TABLE public.spotify_save_actions IS 
    'v0.2: Log of Spotify save actions (liked songs, playlist adds)';

-- =============================================================================
-- STEP 3: ADD HELPER FUNCTIONS
-- =============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for sotd_posts
DROP TRIGGER IF EXISTS update_sotd_posts_updated_at ON public.sotd_posts;
CREATE TRIGGER update_sotd_posts_updated_at
    BEFORE UPDATE ON public.sotd_posts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for spotify_playlists_cache
DROP TRIGGER IF EXISTS update_spotify_playlists_cache_updated_at ON public.spotify_playlists_cache;
CREATE TRIGGER update_spotify_playlists_cache_updated_at
    BEFORE UPDATE ON public.spotify_playlists_cache
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- STEP 4: GRANT PERMISSIONS
-- =============================================================================

-- Grant appropriate permissions (adjust based on your Supabase setup)
-- Note: Supabase typically uses service_role and authenticated roles

GRANT SELECT, INSERT, UPDATE, DELETE ON public.spotify_playlists_cache TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sotd_posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listening_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.explore_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reactions_v2 TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.spotify_save_actions TO authenticated;

GRANT USAGE ON SEQUENCE public.spotify_playlists_cache_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.sotd_posts_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.listening_events_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.explore_items_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.reactions_v2_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.spotify_save_actions_id_seq TO authenticated;

-- =============================================================================
-- MIGRATION COMPLETE
-- =============================================================================

-- Verify tables were created
DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN (
        'spotify_playlists_cache',
        'sotd_posts',
        'listening_events',
        'explore_items',
        'reactions_v2',
        'spotify_save_actions'
    );
    
    RAISE NOTICE 'Migration 003_v0_2_create_tables.sql completed successfully';
    RAISE NOTICE 'Created % new tables for v0.2 schema', table_count;
END $$;

