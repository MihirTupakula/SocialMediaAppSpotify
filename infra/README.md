# Infrastructure

This directory contains database migrations and infrastructure configuration.

## Database Migrations

### Current Schema Version: v0.2 (iPod Wheel MVP)

**Migration Path:**
1. `001_init.sql` / `001_initial_schema.sql` - Original schema
2. `002_critical_fixes.sql` - Bug fixes and improvements
3. **`003_v0_2_create_tables.sql`** ⭐ - New iPod wheel schema
4. **`004_v0_2_backfill.sql`** ⭐ - Data migration
5. **`005_v0_2_deprecate_old.sql`** ⭐ - Mark old tables deprecated
6. `006_v0_2_cleanup.sql` - Future cleanup (run after 2-4 weeks)

### Running Migrations

```bash
# Option 1: Supabase CLI
supabase db push

# Option 2: psql
psql $DATABASE_URL -f migrations/003_v0_2_create_tables.sql
psql $DATABASE_URL -f migrations/004_v0_2_backfill.sql
psql $DATABASE_URL -f migrations/005_v0_2_deprecate_old.sql

# Option 3: Supabase Dashboard
# Copy and paste SQL into SQL Editor
```

### Migration Documentation

- **📖 [V0.2 Migration Guide](./migrations/V0.2_MIGRATION_GUIDE.md)** - Complete reference with queries
- **📋 [Quick Reference](./migrations/QUICK_REFERENCE.md)** - Developer cheat sheet
- **🚀 [README v0.2](./migrations/README_V0.2.md)** - Getting started guide
- **🗺️ [Schema Diagram](./migrations/SCHEMA_DIAGRAM.md)** - Visual ERD
- **📦 [Delivery Summary](./migrations/DELIVERY_SUMMARY.md)** - What was delivered

## Schema Overview

### v0.2 (Current - iPod Wheel MVP)

**Core Tables (Unchanged):**
- **users** - User profiles (extends Supabase auth.users)
- **spotify_accounts** - OAuth tokens (encrypted)
- **tracks** - Cached Spotify track metadata
- **friendships** - User friendship relationships

**New Tables (v0.2):**
- **sotd_posts** - Song of the Day posts (1 per user per day)
- **listening_events** - Current/recent listening activity
- **explore_items** - Stable card IDs for reactions
- **reactions_v2** - Simplified reactions (LIKE, FIRE, FUNNY)
- **spotify_playlists_cache** - Playlist data for save picker
- **spotify_save_actions** - Save/add action logs

**Deprecated Tables (v0.1):**
- ~~**posts**~~ → Migrated to `sotd_posts`
- ~~**now_playing_snapshots**~~ → Migrated to `listening_events`
- ~~**reactions**~~ → Replaced by `reactions_v2`
- ~~**game_results**~~ → Feature removed

## Quick Query Examples

```sql
-- Get today's friend SOTD posts
SELECT sp.*, u.display_name, t.name 
FROM sotd_posts sp
JOIN users u ON u.id = sp.user_id
JOIN tracks t ON t.id = sp.track_id
WHERE sp.post_date = CURRENT_DATE;

-- Get friends currently listening
SELECT le.*, u.display_name, t.name
FROM listening_events le
JOIN users u ON u.id = le.user_id
JOIN tracks t ON t.id = le.track_id
WHERE le.event_type = 'CURRENT'
  AND le.played_at >= now() - INTERVAL '2 minutes';

-- Get reaction summary
SELECT 
  COUNT(*) FILTER (WHERE reaction_type = 'LIKE') AS likes,
  COUNT(*) FILTER (WHERE reaction_type = 'FIRE') AS fires,
  COUNT(*) FILTER (WHERE reaction_type = 'FUNNY') AS funnies
FROM reactions_v2
WHERE explore_item_id = $1;
```

See [Quick Reference](./migrations/QUICK_REFERENCE.md) for more examples.

## Row Level Security (RLS)

RLS policies should be added for production. Examples:

```sql
-- Users see only their own explore items
ALTER TABLE explore_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own items" ON explore_items
  FOR SELECT USING (auth.uid() = viewer_user_id);

-- Users can only react as themselves
ALTER TABLE reactions_v2 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users react as self" ON reactions_v2
  FOR ALL USING (auth.uid() = user_id);
```

## Schema Inspector

```bash
# Inspect current schema
psql $DATABASE_URL -f schema_inspector.sql
```

## Support

For migration questions, see documentation in `migrations/` directory.

