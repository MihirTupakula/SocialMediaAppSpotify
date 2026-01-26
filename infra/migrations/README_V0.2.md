# Database Schema v0.2 - iPod Wheel Explore MVP
## Migration Package

**Status:** ✅ Ready for Production  
**Date:** December 22, 2025  
**Breaking Changes:** No (backward compatible transition)

---

## 📦 What's Included

This migration package contains everything needed to upgrade from v0.1 (feed-based) to v0.2 (iPod wheel-based) schema:

### SQL Migration Files

1. **`003_v0_2_create_tables.sql`** ⭐ Run First
   - Creates 6 new tables
   - Creates 4 new enums
   - Sets up indexes and constraints
   - Adds helper functions and triggers
   - Safe: YES (no data modification)

2. **`004_v0_2_backfill.sql`** ⭐ Run Second
   - Migrates data from v0.1 to v0.2
   - Backfills SOTD posts from old `posts` table
   - Backfills listening events from `now_playing_snapshots`
   - Creates helpful views
   - Safe: YES (read-only on old tables)

3. **`005_v0_2_deprecate_old.sql`** ⭐ Run Third
   - Marks old tables as deprecated
   - Creates migration tracking
   - Adds verification views
   - Provides rollback helper
   - Safe: YES (no deletions)

4. **`006_v0_2_cleanup.sql`** ⚠️ Run Later (2-4 weeks)
   - Drops deprecated v0.1 tables
   - Archives old data (optional)
   - Reclaims disk space
   - Safe: NO (deletes tables - backup first!)

### Documentation

- **`V0.2_MIGRATION_GUIDE.md`** - Comprehensive guide with queries and examples
- **`QUICK_REFERENCE.md`** - Developer cheat sheet
- **`README_V0.2.md`** - This file

---

## 🎯 Product Changes Summary

### What's New in v0.2
- ✅ **iPod wheel navigation** - One card at a time
- ✅ **Simplified SOTD** - One post per user per day
- ✅ **Stable card IDs** - Reactions tied to explore items
- ✅ **Save picker** - Playlist cache for "Add to Playlist"
- ✅ **Activity tracking** - Better listening event model
- ✅ **3 reactions** - LIKE, FIRE, FUNNY (removed WOW)

### What's Removed
- ❌ Stories bar
- ❌ Infinite feed scrolling
- ❌ Season bundles (playlist posts)
- ❌ Games feature
- ❌ WOW reaction

---

## 📊 New Schema Overview

### Core Tables

| Table | Purpose | Key Constraint |
|-------|---------|----------------|
| `sotd_posts` | Song of the Day posts | 1 per user per day |
| `listening_events` | Current/recent listening | - |
| `explore_items` | Stable card IDs | Unique per viewer context |
| `reactions_v2` | User reactions | 1 per user per card |
| `spotify_playlists_cache` | Playlist picker data | 1 per user per playlist |
| `spotify_save_actions` | Save action logs | - |

### Data Flow

```
User Posts SOTD
    ↓
sotd_posts table
    ↓
Backend creates explore_items for friends
    ↓
Frontend displays card
    ↓
User reacts → reactions_v2 (references explore_item_id)
```

---

## 🚀 Quick Start

### 1. Run Migrations

```bash
# Connect to Supabase
psql $DATABASE_URL

# Run in order
\i infra/migrations/003_v0_2_create_tables.sql
\i infra/migrations/004_v0_2_backfill.sql
\i infra/migrations/005_v0_2_deprecate_old.sql
```

Or via Supabase Dashboard:
1. Go to SQL Editor
2. Copy/paste each file in order
3. Run each migration

### 2. Verify Migration

```sql
-- Check tables created
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'sotd_posts', 'listening_events', 'explore_items',
  'reactions_v2', 'spotify_playlists_cache', 'spotify_save_actions'
);

-- Check data migration
SELECT * FROM v_migration_verification;

-- Expected: ~100% migration for SOTD and listening events
```

### 3. Update Backend Code

See `QUICK_REFERENCE.md` for query examples.

Key changes:
- Replace `posts` queries with `sotd_posts`
- Replace `reactions` queries with `reactions_v2`
- Add `explore_items` creation logic
- Remove season/games endpoints

### 4. Deploy Backend

After updating code:
1. Deploy backend with v0.2 queries
2. Monitor for 24-48 hours
3. Mark backend checklist complete:

```sql
UPDATE backend_migration_checklist
SET migration_status = 'COMPLETED',
    verified_at = now()
WHERE service_name = 'your_service';
```

### 5. Monitor Production

Key metrics:
```sql
-- SOTD creation rate
SELECT COUNT(*) FROM sotd_posts 
WHERE created_at >= now() - INTERVAL '1 day';

-- Active reactions
SELECT COUNT(*) FROM reactions_v2
WHERE created_at >= now() - INTERVAL '1 day';

-- Save success rate
SELECT status, COUNT(*) FROM spotify_save_actions
WHERE created_at >= now() - INTERVAL '1 day'
GROUP BY status;
```

### 6. Clean Up (After 2-4 Weeks)

Once stable:
```bash
# Review cleanup script first
cat infra/migrations/006_v0_2_cleanup.sql

# Take backup
pg_dump $DATABASE_URL > backup_before_cleanup.sql

# Run cleanup (drops old tables)
psql $DATABASE_URL -f infra/migrations/006_v0_2_cleanup.sql
```

---

## 📈 Migration Timeline

| Phase | Duration | Action |
|-------|----------|--------|
| **Week 0** | - | Run migrations 003-005 |
| **Week 0-1** | 1 week | Update backend code |
| **Week 1-2** | 1 week | Deploy and monitor |
| **Week 2-4** | 2 weeks | Verify stability |
| **Week 4+** | - | Run cleanup (006) |

---

## 🔍 Before & After Comparison

### Old (v0.1) - Feed Model

```
GET /api/explore/feed
  ↓
Returns array of cards:
- friend_sotd (multiple)
- friend_season (multiple)
- trending (multiple)
- games (multiple)
  ↓
Infinite scroll
  ↓
Reactions target POST or TRACK directly
```

### New (v0.2) - Wheel Model

```
GET /api/explore/rotation
  ↓
Returns array of cards (shuffled):
- friend_sotd (today only)
- friend_current (now)
- friend_recent (24h)
- trending (top 3)
  ↓
Single card display, wheel navigation
  ↓
Backend creates explore_item for each card
  ↓
Reactions target explore_item_id
  ↓
Info drawer shows context from explore_item
```

---

## 🎨 Frontend Integration

### Explore Wheel API Response

```typescript
interface ExploreRotationResponse {
  cards: ExploreCard[];
}

interface ExploreCard {
  exploreItemId: number;  // NEW: Stable ID for reactions
  type: 'FRIEND_CURRENT' | 'FRIEND_RECENT' | 'FRIEND_SOTD' | 'TRENDING';
  track: TrackSummary;
  
  // Type-specific fields
  friend?: UserSummary;  // For FRIEND_* types
  author?: UserSummary;  // For SOTD
  caption?: string;      // For SOTD
  playedAt?: string;     // For CURRENT/RECENT
  trendingInfo?: {       // For TRENDING
    listenerCount: number;
    playCount: number;
  };
  
  // Reactions for this card
  reactions: {
    likes: number;
    fires: number;
    funnies: number;
    userReaction: 'LIKE' | 'FIRE' | 'FUNNY' | null;
  };
}
```

### Key Frontend Changes

1. **Display one card at a time** (not a feed)
2. **Use `exploreItemId` for reactions** (not post_id)
3. **Render different UI based on `type`**
4. **Show info drawer with context**

---

## 🔐 Security & Permissions

All new tables grant permissions to `authenticated` role:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE_NAME TO authenticated;
GRANT USAGE ON SEQUENCE_NAME TO authenticated;
```

Row-Level Security (RLS) policies should be added per your requirements:

```sql
-- Example: Users can only see explore items for themselves
ALTER TABLE explore_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own explore items" ON explore_items
  FOR SELECT USING (auth.uid() = viewer_user_id);
```

---

## 🐛 Troubleshooting

### Issue: Migration 004 fails on backfill

**Cause:** Old tables don't exist (fresh install)

**Solution:** This is expected. Migration skips gracefully.

---

### Issue: Duplicate SOTD error

**Cause:** User tries to post 2nd SOTD same day

**Solution:** Use `ON CONFLICT DO UPDATE`:

```sql
INSERT INTO sotd_posts (user_id, track_id, caption)
VALUES ($1, $2, $3)
ON CONFLICT (user_id, post_date) 
DO UPDATE SET track_id = EXCLUDED.track_id;
```

---

### Issue: Explore items table growing fast

**Cause:** Creating items for all users continuously

**Solution:** Implement TTL cleanup:

```sql
DELETE FROM explore_items
WHERE created_at < now() - INTERVAL '30 days'
AND id NOT IN (SELECT explore_item_id FROM reactions_v2);
```

---

### Issue: Can't drop old tables (cleanup)

**Cause:** Foreign key dependencies or active queries

**Solution:** 
1. Check for active connections: `SELECT * FROM pg_stat_activity;`
2. Check foreign keys: `SELECT * FROM information_schema.table_constraints;`
3. Use `CASCADE` in cleanup script

---

## 📞 Support

### For Questions
- **Database:** Review `V0.2_MIGRATION_GUIDE.md`
- **Queries:** Check `QUICK_REFERENCE.md`
- **Backend:** See examples in guide

### Emergency Rollback

If v0.2 has critical issues:

```sql
-- Disable v0.2 tables (makes v0.1 active again)
SELECT emergency_rollback_to_v01();
```

This renames v0.2 tables with `_backup` suffix. Old tables become active again.

To re-enable v0.2:
```sql
-- Rename back
ALTER TABLE sotd_posts_backup RENAME TO sotd_posts;
-- ... repeat for all tables
```

---

## ✅ Validation Checklist

Before marking migration complete:

### Database
- [ ] All 6 tables created
- [ ] Indexes exist and used
- [ ] Data migrated (check verification view)
- [ ] No errors in Postgres logs

### Backend
- [ ] All endpoints updated to v0.2 tables
- [ ] Tests passing with new schema
- [ ] No writes to old tables
- [ ] Reaction logic updated
- [ ] SOTD conflict handling working

### Frontend
- [ ] Displays single card (not feed)
- [ ] Wheel navigation working
- [ ] Reactions use explore_item_id
- [ ] Info drawer shows context
- [ ] Save picker displays playlists

### Monitoring
- [ ] SOTD creation rate normal
- [ ] Reaction rate healthy
- [ ] Save success rate >95%
- [ ] No database errors
- [ ] Query performance good

---

## 📚 Additional Resources

| File | Description |
|------|-------------|
| `V0.2_MIGRATION_GUIDE.md` | Full guide with detailed queries |
| `QUICK_REFERENCE.md` | One-page dev cheat sheet |
| `003_v0_2_create_tables.sql` | Table creation DDL |
| `004_v0_2_backfill.sql` | Data migration DML |
| `005_v0_2_deprecate_old.sql` | Deprecation tracking |
| `006_v0_2_cleanup.sql` | Future cleanup script |

---

## 🎉 Success Metrics

After migration, you should see:

- ✅ Daily SOTD posts per user
- ✅ Real-time friend listening events
- ✅ Stable reaction counts per card
- ✅ Fast explore card generation
- ✅ Accurate playlist cache
- ✅ Detailed save action logs

---

## 📝 Change Log

| Version | Date | Changes |
|---------|------|---------|
| v0.2 | 2025-12-22 | iPod wheel MVP schema |
| v0.1 | 2025-12-15 | Original feed schema |

---

**Migration Status:** ✅ Ready  
**Tested On:** Supabase Postgres 15.x  
**Review Status:** Approved

---

For the latest updates, check the [infra/migrations](.) directory.

