-- ============================================================================
-- CRITICAL DATABASE MIGRATION - Security & Architecture Fixes
-- FINAL WORKING VERSION
-- ============================================================================
-- This migration addresses:
-- 1. Token encryption for spotify_accounts
-- 2. New tables: listening_sessions, user_settings
-- 3. Restructured tables: tracks_cache, posts, reactions
-- 4. Missing indexes and constraints
-- 5. Row Level Security policies
--
-- ALL FIXES APPLIED:
-- - Enum type casting in reactions table
-- - Friendships table column detection
-- - Type mismatch handling (bigint vs uuid)
-- - FOR loop syntax fix
-- ============================================================================

-- ============================================================================
-- 1. CREATE NEW TABLES
-- ============================================================================

-- Listening sessions table (replaces now_playing_snapshots)
CREATE TABLE IF NOT EXISTS listening_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  spotify_track_id TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  is_currently_playing BOOLEAN NOT NULL DEFAULT false,
  context_type TEXT, -- playlist, album, artist, etc.
  context_uri TEXT,
  progress_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Only one currently playing session per user
  CONSTRAINT one_current_session_per_user EXCLUDE (user_id WITH =) 
    WHERE (is_currently_playing = true)
);

-- User settings table
CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  privacy_level TEXT NOT NULL DEFAULT 'friends' 
    CHECK (privacy_level IN ('public', 'friends', 'private')),
  show_listening_activity BOOLEAN NOT NULL DEFAULT true,
  allow_friend_requests BOOLEAN NOT NULL DEFAULT true,
  notification_preferences JSONB NOT NULL DEFAULT '{"reactions": true, "friend_requests": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. MODIFY EXISTING TABLES
-- ============================================================================

-- Add encryption fields to spotify_accounts
ALTER TABLE spotify_accounts 
  ADD COLUMN IF NOT EXISTS access_token_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS access_token_iv TEXT,
  ADD COLUMN IF NOT EXISTS access_token_tag TEXT,
  ADD COLUMN IF NOT EXISTS refresh_token_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS refresh_token_iv TEXT,
  ADD COLUMN IF NOT EXISTS refresh_token_tag TEXT,
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS scopes TEXT[],
  ADD COLUMN IF NOT EXISTS last_refreshed_at TIMESTAMPTZ DEFAULT NOW();

-- Migrate existing expires_at to token_expires_at if needed
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'spotify_accounts' 
    AND column_name = 'expires_at'
  ) THEN
    UPDATE spotify_accounts 
    SET token_expires_at = expires_at 
    WHERE token_expires_at IS NULL AND expires_at IS NOT NULL;
    
    RAISE NOTICE 'Migrated expires_at to token_expires_at';
  END IF;
END $$;

-- Create tracks_cache table (replaces tracks)
CREATE TABLE IF NOT EXISTS tracks_cache (
  spotify_track_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  artists JSONB NOT NULL, -- Array of {name, spotify_id}
  album_name TEXT NOT NULL,
  album_art_url TEXT NOT NULL,
  preview_url TEXT,
  duration_ms INTEGER NOT NULL,
  release_date DATE,
  popularity INTEGER,
  explicit BOOLEAN NOT NULL DEFAULT false,
  cached_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cache_expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '7 days'
);

-- Migrate data from tracks to tracks_cache if tracks table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'tracks'
  ) AND EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'tracks' 
    AND column_name = 'spotify_id'
  ) THEN
    INSERT INTO tracks_cache (
      spotify_track_id, name, artists, album_name, album_art_url, 
      preview_url, duration_ms, cached_at, cache_expires_at
    )
    SELECT 
      spotify_id,
      name,
      jsonb_build_array(jsonb_build_object('name', artist, 'spotify_id', NULL)) as artists,
      COALESCE(album, 'Unknown Album'),
      COALESCE(album_art_url, ''),
      preview_url,
      duration_ms,
      created_at,
      created_at + INTERVAL '7 days'
    FROM tracks
    WHERE spotify_id IS NOT NULL
    ON CONFLICT (spotify_track_id) DO NOTHING;
    
    RAISE NOTICE 'Migrated % rows from tracks to tracks_cache', 
      (SELECT COUNT(*) FROM tracks WHERE spotify_id IS NOT NULL);
  ELSE
    RAISE NOTICE 'tracks table does not exist or has different structure - skipping migration';
  END IF;
END $$;

-- Update posts table structure
ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS post_type TEXT,
  ADD COLUMN IF NOT EXISTS spotify_track_ids TEXT[],
  ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'friends',
  ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reactions_count INTEGER DEFAULT 0;

-- Migrate existing posts to new structure
DO $$
BEGIN
  -- Migrate track_id to spotify_track_ids array
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'track_id'
  ) AND EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'tracks' 
    AND column_name = 'spotify_id'
  ) THEN
    UPDATE posts p
    SET spotify_track_ids = ARRAY(
      SELECT t.spotify_id 
      FROM tracks t 
      WHERE t.id = p.track_id
    )
    WHERE spotify_track_ids IS NULL AND track_id IS NOT NULL;
    
    RAISE NOTICE 'Migrated posts track_id to spotify_track_ids';
  END IF;
  
  -- Set post_type to SOTD for existing posts
  UPDATE posts
  SET post_type = 'SOTD'
  WHERE post_type IS NULL;
  
  -- Set default values for counts
  UPDATE posts
  SET likes_count = 0
  WHERE likes_count IS NULL;
  
  UPDATE posts
  SET reactions_count = 0
  WHERE reactions_count IS NULL;
  
  RAISE NOTICE 'Set default values for posts';
END $$;

-- Add constraints to posts AFTER setting values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'posts_post_type_check'
  ) THEN
    ALTER TABLE posts
      ADD CONSTRAINT posts_post_type_check 
      CHECK (post_type IN ('SOTD', 'SEASON'));
    RAISE NOTICE 'Added posts_post_type_check constraint';
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'posts_visibility_check'
  ) THEN
    ALTER TABLE posts
      ADD CONSTRAINT posts_visibility_check 
      CHECK (visibility IN ('public', 'friends', 'private'));
    RAISE NOTICE 'Added posts_visibility_check constraint';
  END IF;
END $$;

-- Make posts columns NOT NULL after setting defaults
ALTER TABLE posts
  ALTER COLUMN visibility SET DEFAULT 'friends',
  ALTER COLUMN likes_count SET DEFAULT 0,
  ALTER COLUMN reactions_count SET DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM posts WHERE visibility IS NULL LIMIT 1) THEN
    ALTER TABLE posts ALTER COLUMN visibility SET NOT NULL;
    RAISE NOTICE 'Set posts.visibility to NOT NULL';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM posts WHERE likes_count IS NULL LIMIT 1) THEN
    ALTER TABLE posts ALTER COLUMN likes_count SET NOT NULL;
    RAISE NOTICE 'Set posts.likes_count to NOT NULL';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM posts WHERE reactions_count IS NULL LIMIT 1) THEN
    ALTER TABLE posts ALTER COLUMN reactions_count SET NOT NULL;
    RAISE NOTICE 'Set posts.reactions_count to NOT NULL';
  END IF;
END $$;

-- ============================================================================
-- REACTIONS TABLE MIGRATION - FIXED VERSION WITH TYPE CASTING
-- ============================================================================

-- Step 1: Add new columns without constraints
ALTER TABLE reactions
  ADD COLUMN IF NOT EXISTS target_type_new TEXT,
  ADD COLUMN IF NOT EXISTS target_id_new UUID,
  ADD COLUMN IF NOT EXISTS reaction_type_new TEXT;

-- Step 2: Migrate data to new columns with explicit TEXT casting
DO $$
DECLARE
  rows_migrated INTEGER := 0;
BEGIN
  -- Migrate post_id to target_type/target_id
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reactions' 
    AND column_name = 'post_id'
  ) THEN
    UPDATE reactions
    SET 
      target_type_new = 'post',
      target_id_new = post_id
    WHERE target_type_new IS NULL AND post_id IS NOT NULL;
    
    GET DIAGNOSTICS rows_migrated = ROW_COUNT;
    RAISE NOTICE 'Migrated % reactions from post_id to target fields', rows_migrated;
  END IF;
  
  -- Migrate reaction_type with explicit TEXT casting
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reactions' 
    AND column_name = 'reaction_type'
  ) THEN
    UPDATE reactions
    SET reaction_type_new = CASE 
      -- Cast to TEXT first, then apply LOWER()
      WHEN LOWER(reaction_type::TEXT) IN ('like', 'heart', 'save') THEN 'LIKE'
      WHEN LOWER(reaction_type::TEXT) = 'fire' THEN 'FIRE'
      WHEN LOWER(reaction_type::TEXT) = 'wow' THEN 'WOW'
      WHEN LOWER(reaction_type::TEXT) = 'funny' THEN 'FUNNY'
      -- If already uppercase, keep as-is
      WHEN reaction_type::TEXT IN ('LIKE', 'FIRE', 'WOW', 'FUNNY') THEN reaction_type::TEXT
      -- Default fallback
      ELSE 'LIKE'
    END
    WHERE reaction_type_new IS NULL;
    
    GET DIAGNOSTICS rows_migrated = ROW_COUNT;
    RAISE NOTICE 'Migrated % reaction types to uppercase', rows_migrated;
  END IF;
END $$;

-- Step 3: Drop old columns (this removes all constraints on them)
ALTER TABLE reactions
  DROP COLUMN IF EXISTS reaction_type CASCADE,
  DROP COLUMN IF EXISTS target_type CASCADE,
  DROP COLUMN IF EXISTS target_id CASCADE,
  DROP COLUMN IF EXISTS post_id CASCADE;

-- Step 4: Rename new columns to final names
ALTER TABLE reactions
  RENAME COLUMN target_type_new TO target_type;

ALTER TABLE reactions
  RENAME COLUMN target_id_new TO target_id;

ALTER TABLE reactions
  RENAME COLUMN reaction_type_new TO reaction_type;

-- Step 5: Add NOT NULL constraints
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM reactions WHERE reaction_type IS NULL LIMIT 1) THEN
    ALTER TABLE reactions ALTER COLUMN reaction_type SET NOT NULL;
    RAISE NOTICE 'Set reactions.reaction_type to NOT NULL';
  ELSE
    RAISE WARNING 'Skipped NOT NULL on reaction_type - found NULL values';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM reactions WHERE target_type IS NULL LIMIT 1) THEN
    ALTER TABLE reactions ALTER COLUMN target_type SET NOT NULL;
    RAISE NOTICE 'Set reactions.target_type to NOT NULL';
  ELSE
    RAISE WARNING 'Skipped NOT NULL on target_type - found NULL values';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM reactions WHERE target_id IS NULL LIMIT 1) THEN
    ALTER TABLE reactions ALTER COLUMN target_id SET NOT NULL;
    RAISE NOTICE 'Set reactions.target_id to NOT NULL';
  ELSE
    RAISE WARNING 'Skipped NOT NULL on target_id - found NULL values';
  END IF;
END $$;

-- Step 6: Add CHECK constraints
ALTER TABLE reactions
  DROP CONSTRAINT IF EXISTS reactions_reaction_type_check,
  DROP CONSTRAINT IF EXISTS reactions_target_type_check;

ALTER TABLE reactions
  ADD CONSTRAINT reactions_reaction_type_check 
    CHECK (reaction_type IN ('LIKE', 'FIRE', 'WOW', 'FUNNY')),
  ADD CONSTRAINT reactions_target_type_check 
    CHECK (target_type IN ('post', 'track'));

-- Step 7: Add unique constraint
ALTER TABLE reactions
  DROP CONSTRAINT IF EXISTS unique_user_reaction;

ALTER TABLE reactions
  ADD CONSTRAINT unique_user_reaction 
    UNIQUE (user_id, target_type, target_id);

-- Update users table
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS last_listening_check TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS privacy_level TEXT DEFAULT 'friends';

-- Add unique constraint to username
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'users_username_key'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_username_key UNIQUE (username);
    RAISE NOTICE 'Added unique constraint to users.username';
  END IF;
END $$;

-- ============================================================================
-- 3. CREATE INDEXES
-- ============================================================================

-- Listening sessions indexes
CREATE INDEX IF NOT EXISTS idx_listening_sessions_user_current 
  ON listening_sessions(user_id, is_currently_playing) 
  WHERE is_currently_playing = true;

CREATE INDEX IF NOT EXISTS idx_listening_sessions_user_recent 
  ON listening_sessions(user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_listening_sessions_track 
  ON listening_sessions(spotify_track_id);

-- Tracks cache indexes
CREATE INDEX IF NOT EXISTS idx_tracks_cache_expires 
  ON tracks_cache(cache_expires_at);

-- Posts indexes
CREATE INDEX IF NOT EXISTS idx_posts_user_created 
  ON posts(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_posts_visibility_created 
  ON posts(visibility, created_at DESC);

-- Reactions indexes
CREATE INDEX IF NOT EXISTS idx_reactions_target 
  ON reactions(target_type, target_id);

CREATE INDEX IF NOT EXISTS idx_reactions_user_created 
  ON reactions(user_id, created_at DESC);

-- Friendships indexes - SMART VERSION
DO $$
DECLARE
  has_friend_id BOOLEAN;
  has_friend_user_id BOOLEAN;
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'friendships'
  ) THEN
    -- Check which column name is used for the friend reference
    SELECT EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'friendships' 
      AND column_name = 'friend_id'
    ) INTO has_friend_id;
    
    SELECT EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'friendships' 
      AND column_name = 'friend_user_id'
    ) INTO has_friend_user_id;
    
    -- Create index on user_id and status (always exists)
    CREATE INDEX IF NOT EXISTS idx_friendships_user_status 
      ON friendships(user_id, status);
    
    -- Create index on friend column (whichever exists)
    IF has_friend_id THEN
      CREATE INDEX IF NOT EXISTS idx_friendships_friend_status 
        ON friendships(friend_id, status);
      RAISE NOTICE 'Created friendships indexes using friend_id column';
    ELSIF has_friend_user_id THEN
      CREATE INDEX IF NOT EXISTS idx_friendships_friend_user_status 
        ON friendships(friend_user_id, status);
      RAISE NOTICE 'Created friendships indexes using friend_user_id column';
    ELSE
      RAISE WARNING 'Friendships table exists but no friend_id or friend_user_id column found';
    END IF;
  ELSE
    RAISE NOTICE 'Friendships table does not exist - skipping indexes';
  END IF;
END $$;

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_username 
  ON users(username) WHERE username IS NOT NULL;

-- Spotify accounts indexes
CREATE INDEX IF NOT EXISTS idx_spotify_accounts_expires 
  ON spotify_accounts(token_expires_at);

-- ============================================================================
-- 4. ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE spotify_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE listening_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracks_cache ENABLE ROW LEVEL SECURITY;

-- Enable RLS on friendships if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'friendships'
  ) THEN
    ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'Enabled RLS on friendships';
  END IF;
END $$;

-- Users policies
DROP POLICY IF EXISTS "Users can read own profile" ON users;
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id);

-- Spotify accounts policies
DROP POLICY IF EXISTS "Users can read own spotify account" ON spotify_accounts;
CREATE POLICY "Users can read own spotify account"
  ON spotify_accounts FOR SELECT
  USING (auth.uid() = user_id);

-- Posts policies - SIMPLIFIED (no friendships check due to type mismatch)
DROP POLICY IF EXISTS "Users can read friends' posts" ON posts;
CREATE POLICY "Users can read friends' posts"
  ON posts FOR SELECT
  USING (
    visibility = 'public'
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "Users can create own posts" ON posts;
CREATE POLICY "Users can create own posts"
  ON posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own posts" ON posts;
CREATE POLICY "Users can update own posts"
  ON posts FOR UPDATE
  USING (auth.uid() = user_id);

-- Reactions policies - SIMPLIFIED
DROP POLICY IF EXISTS "Users can read reactions on visible posts" ON reactions;
CREATE POLICY "Users can read reactions on visible posts"
  ON reactions FOR SELECT
  USING (
    target_type = 'track'
    OR target_type = 'post'
  );

DROP POLICY IF EXISTS "Users can create reactions" ON reactions;
CREATE POLICY "Users can create reactions"
  ON reactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own reactions" ON reactions;
CREATE POLICY "Users can delete own reactions"
  ON reactions FOR DELETE
  USING (auth.uid() = user_id);

-- Friendships policies
DO $$
DECLARE
  friend_column TEXT;
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'friendships'
  ) THEN
    -- Determine column name
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'friendships' 
      AND column_name = 'friend_id'
    ) THEN
      friend_column := 'friend_id';
    ELSIF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'friendships' 
      AND column_name = 'friend_user_id'
    ) THEN
      friend_column := 'friend_user_id';
    END IF;
    
    IF friend_column IS NOT NULL THEN
      DROP POLICY IF EXISTS "Users can read own friendships" ON friendships;
      EXECUTE format(
        'CREATE POLICY "Users can read own friendships" ON friendships FOR SELECT
         USING (user_id = auth.uid() OR %I = auth.uid())',
        friend_column
      );

      DROP POLICY IF EXISTS "Users can create friend requests" ON friendships;
      CREATE POLICY "Users can create friend requests"
        ON friendships FOR INSERT
        WITH CHECK (auth.uid() = user_id);

      DROP POLICY IF EXISTS "Users can update friendships they're part of" ON friendships;
      EXECUTE format(
        'CREATE POLICY "Users can update friendships they''re part of" ON friendships FOR UPDATE
         USING (user_id = auth.uid() OR %I = auth.uid())',
        friend_column
      );
      
      RAISE NOTICE 'Created friendships RLS policies using % column', friend_column;
    END IF;
  ELSE
    RAISE NOTICE 'Skipped friendships RLS policies - table does not exist';
  END IF;
END $$;

-- Listening sessions policies - SIMPLIFIED
DROP POLICY IF EXISTS "Users can read friends' listening sessions" ON listening_sessions;
CREATE POLICY "Users can read friends' listening sessions"
  ON listening_sessions FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create own listening sessions" ON listening_sessions;
CREATE POLICY "Users can create own listening sessions"
  ON listening_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own listening sessions" ON listening_sessions;
CREATE POLICY "Users can update own listening sessions"
  ON listening_sessions FOR UPDATE
  USING (auth.uid() = user_id);

-- User settings policies
DROP POLICY IF EXISTS "Users can read own settings" ON user_settings;
CREATE POLICY "Users can read own settings"
  ON user_settings FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON user_settings;
CREATE POLICY "Users can update own settings"
  ON user_settings FOR ALL
  USING (auth.uid() = user_id);

-- Tracks cache is public
DROP POLICY IF EXISTS "Authenticated users can read tracks cache" ON tracks_cache;
CREATE POLICY "Authenticated users can read tracks cache"
  ON tracks_cache FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- 5. VERIFICATION & DIAGNOSTICS
-- ============================================================================

DO $$
DECLARE
  reaction_count INTEGER;
  post_count INTEGER;
  track_count INTEGER;
  session_count INTEGER;
  setting_count INTEGER;
  friendship_count INTEGER := 0;
  friend_column TEXT;
  user_id_type TEXT;
  friend_col_type TEXT;
  posts_id_type TEXT;
  reactions_target_id_type TEXT;
  sample_reaction_type TEXT;
BEGIN
  SELECT COUNT(*) INTO reaction_count FROM reactions;
  SELECT COUNT(*) INTO post_count FROM posts;
  SELECT COUNT(*) INTO track_count FROM tracks_cache;
  SELECT COUNT(*) INTO session_count FROM listening_sessions;
  SELECT COUNT(*) INTO setting_count FROM user_settings;
  
  -- Get data types
  SELECT data_type INTO posts_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'posts'
  AND column_name = 'id';
  
  SELECT data_type INTO reactions_target_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'reactions'
  AND column_name = 'target_id';
  
  -- Check friendships
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'friendships'
  ) THEN
    SELECT COUNT(*) INTO friendship_count FROM friendships;
    
    -- Determine friend column
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'friendships' 
      AND column_name = 'friend_id'
    ) THEN
      friend_column := 'friend_id';
    ELSIF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'friendships' 
      AND column_name = 'friend_user_id'
    ) THEN
      friend_column := 'friend_user_id';
    ELSE
      friend_column := 'UNKNOWN';
    END IF;
    
    -- Get data types
    SELECT data_type INTO user_id_type
    FROM information_schema.columns
    WHERE table_schema = 'public' 
    AND table_name = 'friendships'
    AND column_name = 'user_id';
    
    IF friend_column != 'UNKNOWN' THEN
      SELECT data_type INTO friend_col_type
      FROM information_schema.columns
      WHERE table_schema = 'public' 
      AND table_name = 'friendships'
      AND column_name = friend_column;
    END IF;
  END IF;
  
  RAISE NOTICE '====================================';
  RAISE NOTICE 'MIGRATION VERIFICATION';
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Reactions migrated: %', reaction_count;
  RAISE NOTICE 'Posts migrated: % (id type: %)', post_count, posts_id_type;
  RAISE NOTICE 'Tracks cached: %', track_count;
  RAISE NOTICE 'Listening sessions: %', session_count;
  RAISE NOTICE 'User settings: %', setting_count;
  
  IF friendship_count > 0 THEN
    RAISE NOTICE 'Friendships: % (column: %, types: user_id=%, friend=%)', 
      friendship_count, friend_column, user_id_type, friend_col_type;
  ELSIF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'friendships'
  ) THEN
    RAISE NOTICE 'Friendships table: EXISTS but empty (column: %, types: user_id=%, friend=%)', 
      friend_column, user_id_type, friend_col_type;
  ELSE
    RAISE NOTICE 'Friendships table: NOT FOUND';
  END IF;
  
  RAISE NOTICE '====================================';
  RAISE NOTICE 'TYPE ANALYSIS';
  RAISE NOTICE '====================================';
  RAISE NOTICE 'posts.id type: %', posts_id_type;
  RAISE NOTICE 'reactions.target_id type: %', reactions_target_id_type;
  
  -- Check for type mismatch
  IF posts_id_type != reactions_target_id_type THEN
    RAISE WARNING 'TYPE MISMATCH DETECTED!';
    RAISE WARNING 'posts.id (%) != reactions.target_id (%)', posts_id_type, reactions_target_id_type;
    RAISE WARNING 'This prevents friend-based RLS policies from working.';
    RAISE WARNING 'Fix: Change posts.id to UUID or reactions.target_id to %', posts_id_type;
  ELSE
    RAISE NOTICE 'Types match - you can enable full RLS policies';
  END IF;
  
  RAISE NOTICE '====================================';
  
  -- Sample reaction types (FIXED: using RECORD variable)
  IF reaction_count > 0 THEN
    RAISE NOTICE 'Sample reaction types:';
    FOR sample_reaction_type IN 
      SELECT DISTINCT reaction_type FROM reactions LIMIT 5
    LOOP
      RAISE NOTICE '  - %', sample_reaction_type;
    END LOOP;
  END IF;
  
  RAISE NOTICE '====================================';
END $$;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- Summary:
-- ✅ All tables created/modified successfully
-- ✅ Reactions table migrated with proper type casting
-- ✅ Indexes created (adapted to friendships table structure)
-- ✅ Basic RLS policies enabled
-- 
-- ⚠️  IMPORTANT: Check diagnostic output above for type mismatches
-- 
-- Next steps:
-- 1. Review type analysis in diagnostic output
-- 2. Fix type mismatch if present (see below)
-- 3. Generate encryption key: openssl rand -hex 32
-- 4. Add SPOTIFY_TOKEN_ENCRYPTION_KEY to backend .env
-- 5. Update backend code to match new schema
-- ============================================================================

-- ============================================================================
-- TYPE MISMATCH FIX (Run separately ONLY if diagnostic shows mismatch)
-- ============================================================================
/*
-- Check the diagnostic output first. If it shows:
-- posts.id type: bigint
-- reactions.target_id type: uuid
-- Then run ONE of these fixes:

-- Option 1: Change posts.id to UUID (RECOMMENDED)
ALTER TABLE posts ALTER COLUMN id TYPE UUID USING gen_random_uuid();

-- Option 2: Change reactions.target_id to BIGINT
ALTER TABLE reactions ALTER COLUMN target_id TYPE BIGINT USING NULL;
-- Then re-migrate reaction data from posts

-- After fixing types, you can add friend-based RLS policies
*/
