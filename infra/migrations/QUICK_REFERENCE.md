# v0.2 Schema Quick Reference
**iPod Wheel Explore MVP - Developer Cheat Sheet**

---

## 🚀 TL;DR

**What Changed:**
- Feed → Single card rotation
- Stories bar → Removed
- Season bundles → Removed  
- Games → Removed
- 4 reactions → 3 reactions (LIKE, FIRE, FUNNY)

**New Tables:**
- `sotd_posts` - One song per user per day
- `listening_events` - Current/recent activity
- `explore_items` - Stable card IDs
- `reactions_v2` - New reactions
- `spotify_playlists_cache` - Save picker data
- `spotify_save_actions` - Save logging

---

## 📋 Table Mapping

| Old (v0.1) | New (v0.2) | Notes |
|------------|------------|-------|
| `posts` (SOTD) | `sotd_posts` | 1 per user per day |
| `posts` (SEASON) | ❌ Removed | Feature cut |
| `now_playing_snapshots` | `listening_events` | CURRENT/RECENT types |
| `reactions` | `reactions_v2` | Different target model |
| - | `explore_items` | New: stable card IDs |
| - | `spotify_playlists_cache` | New: for save picker |
| - | `spotify_save_actions` | New: logging |

---

## 🔑 Primary Keys & Unique Constraints

```sql
-- One SOTD per user per day
sotd_posts: UNIQUE(user_id, post_date)

-- One reaction per user per card
reactions_v2: UNIQUE(user_id, explore_item_id)

-- One cache entry per user per playlist
spotify_playlists_cache: UNIQUE(user_id, spotify_playlist_id)

-- Unique explore items per viewer context
explore_items: UNIQUE(viewer_user_id, type, source_user_id, 
                      track_id, sotd_post_id, listening_event_id)
```

---

## 📊 Common Queries

### Create SOTD (Replace if Exists)

```sql
INSERT INTO sotd_posts (user_id, track_id, caption)
VALUES ($1, $2, $3)
ON CONFLICT (user_id, post_date) 
DO UPDATE SET track_id = EXCLUDED.track_id, 
              caption = EXCLUDED.caption
RETURNING *;
```

### Toggle Reaction

```sql
-- Add/change
INSERT INTO reactions_v2 (user_id, explore_item_id, reaction_type)
VALUES ($1, $2, $3::reaction_type_v2)
ON CONFLICT (user_id, explore_item_id) 
DO UPDATE SET reaction_type = EXCLUDED.reaction_type
RETURNING *;

-- Remove
DELETE FROM reactions_v2 
WHERE user_id = $1 AND explore_item_id = $2;
```

### Get Friends' Latest SOTD

```sql
SELECT sp.*, u.display_name, t.*
FROM sotd_posts sp
JOIN users u ON u.id = sp.user_id
JOIN tracks t ON t.id = sp.track_id
JOIN friendships f ON 
  ((f.user_id = $1 AND f.friend_id = sp.user_id) OR
   (f.friend_id = $1 AND f.user_id = sp.user_id))
WHERE f.status = 'ACCEPTED'
  AND sp.post_date = CURRENT_DATE
  AND sp.user_id != $1
ORDER BY sp.created_at DESC;
```

### Get Currently Listening Friends

```sql
SELECT DISTINCT ON (le.user_id) 
  le.*, u.display_name, t.*
FROM listening_events le
JOIN users u ON u.id = le.user_id
JOIN tracks t ON t.id = le.track_id
JOIN friendships f ON
  ((f.user_id = $1 AND f.friend_id = le.user_id) OR
   (f.friend_id = $1 AND f.user_id = le.user_id))
WHERE f.status = 'ACCEPTED'
  AND le.event_type = 'CURRENT'
  AND le.played_at >= now() - INTERVAL '2 minutes'
  AND le.user_id != $1
ORDER BY le.user_id, le.played_at DESC;
```

### Get Trending Tracks

```sql
WITH friend_ids AS (
  SELECT CASE 
    WHEN f.user_id = $1 THEN f.friend_id
    ELSE f.user_id
  END AS friend_user_id
  FROM friendships f
  WHERE (f.user_id = $1 OR f.friend_id = $1)
    AND f.status = 'ACCEPTED'
)
SELECT t.*, 
  COUNT(DISTINCT le.user_id) AS listeners,
  COUNT(*) AS plays
FROM listening_events le
JOIN tracks t ON t.id = le.track_id
JOIN friend_ids fi ON fi.friend_user_id = le.user_id
WHERE le.played_at >= now() - INTERVAL '24 hours'
GROUP BY t.id
ORDER BY listeners DESC, plays DESC
LIMIT 10;
```

### Create/Get Explore Item

```sql
INSERT INTO explore_items (
  viewer_user_id, type, source_user_id, 
  track_id, sotd_post_id, reason_code
)
VALUES ($1, $2, $3, $4, $5, $6)
ON CONFLICT DO UPDATE SET reason_payload = EXCLUDED.reason_payload
RETURNING id;
```

### Get Reaction Summary

```sql
SELECT 
  COUNT(*) FILTER (WHERE reaction_type = 'LIKE') AS likes,
  COUNT(*) FILTER (WHERE reaction_type = 'FIRE') AS fires,
  COUNT(*) FILTER (WHERE reaction_type = 'FUNNY') AS funnies,
  (SELECT reaction_type FROM reactions_v2 
   WHERE explore_item_id = $1 AND user_id = $2) AS user_reaction
FROM reactions_v2
WHERE explore_item_id = $1;
```

---

## 🎯 Enum Values

```sql
-- Listening event types
listening_event_type: 'CURRENT' | 'RECENT'

-- Explore card types
explore_item_type: 'FRIEND_CURRENT' | 'FRIEND_RECENT' | 
                   'FRIEND_SOTD' | 'TRENDING'

-- Reaction types (v0.2)
reaction_type_v2: 'LIKE' | 'FIRE' | 'FUNNY'

-- Save destinations
spotify_save_destination_type: 'LIKED' | 'PLAYLIST'
```

---

## 📍 Indexes to Use

```sql
-- Fast user lookups
sotd_posts(user_id, post_date DESC)
listening_events(user_id, played_at DESC)
spotify_playlists_cache(user_id)

-- Fast card lookups
explore_items(viewer_user_id, created_at DESC)
explore_items(viewer_user_id, type)

-- Fast reaction lookups
reactions_v2(explore_item_id)
reactions_v2(user_id)

-- Fast listening queries
listening_events(user_id, event_type, played_at DESC)
listening_events(track_id, played_at DESC)
```

---

## ⚠️ Important Business Rules

1. **One SOTD per user per day** - Use `ON CONFLICT DO UPDATE`
2. **One reaction per user per card** - Use `ON CONFLICT DO UPDATE`
3. **CURRENT events expire after 2 minutes** - Filter in query
4. **RECENT events are last 24 hours** - Filter in query
5. **Explore items are viewer-specific** - Always filter by `viewer_user_id`

---

## 🔄 Migration Status Check

```sql
-- Verify migration
SELECT * FROM v_migration_verification;

-- Check backend progress
SELECT * FROM backend_migration_checklist 
WHERE migration_status != 'COMPLETED';

-- Count new data
SELECT 
  (SELECT COUNT(*) FROM sotd_posts) AS sotd_count,
  (SELECT COUNT(*) FROM listening_events) AS listening_count,
  (SELECT COUNT(*) FROM explore_items) AS explore_items_count,
  (SELECT COUNT(*) FROM reactions_v2) AS reactions_count;
```

---

## 🐛 Debugging

### Find Orphaned Records

```sql
-- SOTD without tracks
SELECT sp.* FROM sotd_posts sp
LEFT JOIN tracks t ON t.id = sp.track_id
WHERE t.id IS NULL;

-- Explore items without tracks
SELECT ei.* FROM explore_items ei
LEFT JOIN tracks t ON t.id = ei.track_id
WHERE t.id IS NULL;
```

### Check Reaction Counts

```sql
SELECT 
  ei.type,
  COUNT(DISTINCT r.user_id) AS unique_reactors,
  COUNT(*) AS total_reactions
FROM explore_items ei
LEFT JOIN reactions_v2 r ON r.explore_item_id = ei.id
GROUP BY ei.type;
```

### Monitor Active Listeners

```sql
SELECT COUNT(DISTINCT user_id) AS active_listeners
FROM listening_events
WHERE event_type = 'CURRENT'
  AND played_at >= now() - INTERVAL '2 minutes';
```

---

## 📚 Related Files

- **Migration Scripts:** `infra/migrations/003_*.sql`, `004_*.sql`, `005_*.sql`
- **Full Guide:** `V0.2_MIGRATION_GUIDE.md`
- **Schema Inspector:** `infra/schema_inspector.sql`

---

## 🆘 Emergency Rollback

```sql
-- If v0.2 has critical issues
SELECT emergency_rollback_to_v01();

-- This renames v0.2 tables with _backup suffix
-- and reactivates v0.1 tables
```

---

## ✅ Checklist for Backend Devs

- [ ] Update imports to use v0.2 table names
- [ ] Change `posts` → `sotd_posts` queries
- [ ] Change `reactions` → `reactions_v2` queries
- [ ] Add `explore_items` creation logic
- [ ] Update reaction summary aggregation
- [ ] Remove season/games code paths
- [ ] Update tests to use v0.2 schema
- [ ] Verify no writes to deprecated tables
- [ ] Test SOTD unique constraint handling
- [ ] Test reaction toggle logic

---

**Questions?** Check `V0.2_MIGRATION_GUIDE.md` or ask in #backend-help

