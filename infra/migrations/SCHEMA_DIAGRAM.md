# Schema v0.2 Entity Relationship Diagram

## Visual Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CORE EXISTING TABLES                        │
│                         (Unchanged in v0.2)                         │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────┐         ┌─────────────────┐         ┌───────────────┐
│   users     │────────▶│  friendships    │◀────────│    users      │
│             │         │                 │         │               │
│ id (PK)     │         │ id (PK)         │         │ (friend)      │
│ username    │         │ user_id (FK)    │         │               │
│ display_name│         │ friend_id (FK)  │         │               │
│ avatar_url  │         │ status          │         │               │
│ email       │         │ created_at      │         │               │
└─────────────┘         └─────────────────┘         └───────────────┘
      │
      │
      ▼
┌──────────────────┐
│ spotify_accounts │
│                  │
│ id (PK)          │
│ user_id (FK)     │
│ spotify_user_id  │
│ encrypted_token  │
│ refresh_token    │
└──────────────────┘


                        ┌─────────────┐
                        │   tracks    │◀────────────┐
                        │             │             │
                        │ id (PK)     │             │
                        │ spotify_id  │             │
                        │ name        │             │
                        │ artist_name │             │
                        │ album_art   │             │
                        │ preview_url │             │
                        └─────────────┘             │
                              ▲                     │
                              │                     │
        ┌─────────────────────┼─────────────────────┼────────────┐
        │                     │                     │            │
        │                     │                     │            │


┌─────────────────────────────────────────────────────────────────────┐
│                        NEW TABLES (v0.2)                            │
└─────────────────────────────────────────────────────────────────────┘


┌─────────────────────┐              ┌──────────────────────┐
│    sotd_posts       │              │  listening_events    │
│                     │              │                      │
│ id (PK)             │              │ id (PK)              │
│ user_id (FK) ───────┼──────┐       │ user_id (FK) ────────┼───┐
│ track_id (FK) ──────┼──────┼───────┼─▶track_id (FK)       │   │
│ caption             │      │       │ event_type (enum)    │   │
│ post_date           │      │       │   - CURRENT          │   │
│ created_at          │      │       │   - RECENT           │   │
│                     │      │       │ played_at            │   │
│ UNIQUE:             │      │       │ context (jsonb)      │   │
│  (user_id,post_date)│      │       │                      │   │
└─────────────────────┘      │       └──────────────────────┘   │
         │                   │                  │                │
         │                   │                  │                │
         ▼                   │                  ▼                │
                             │                                   │
┌─────────────────────────────────────────────────────────────┐ │
│                    explore_items                            │ │
│                                                             │ │
│  id (PK)                                                    │ │
│  viewer_user_id (FK) ───────────────────────────────────────┼─┘
│  type (enum)                                                │
│    - FRIEND_CURRENT                                         │
│    - FRIEND_RECENT                                          │
│    - FRIEND_SOTD                                            │
│    - TRENDING                                               │
│  source_user_id (FK) ───────────────────────────────────────┼───┐
│  track_id (FK) ──────────────────────────────────────────────┐  │
│  sotd_post_id (FK) ──────────────────▲                      │  │
│  listening_event_id (FK) ────────────┘                      │  │
│  reason_code                                                │  │
│  reason_payload (jsonb)                                     │  │
│  created_at                                                 │  │
│                                                             │  │
│  UNIQUE: (viewer, type, source, track, sotd, listening)    │  │
└─────────────────────────────────────────────────────────────┘  │
         │                                                        │
         │                                                        │
         ▼                                                        │
                                                                  │
┌─────────────────────┐                                          │
│   reactions_v2      │                                          │
│                     │                                          │
│ id (PK)             │                                          │
│ user_id (FK) ───────┼──────────────────────────────────────────┘
│ explore_item_id (FK)│──▶ references explore_items.id
│ reaction_type (enum)│
│   - LIKE            │
│   - FIRE            │
│   - FUNNY           │
│ created_at          │
│                     │
│ UNIQUE:             │
│  (user_id,          │
│   explore_item_id)  │
└─────────────────────┘


┌──────────────────────────┐         ┌─────────────────────────┐
│ spotify_playlists_cache  │         │ spotify_save_actions    │
│                          │         │                         │
│ id (PK)                  │         │ id (PK)                 │
│ user_id (FK) ────────────┼───┐     │ user_id (FK) ───────────┼───┐
│ spotify_playlist_id      │   │     │ track_id (FK) ──────────┼─┐ │
│ name                     │   │     │ destination_type (enum) │ │ │
│ image_url                │   │     │   - LIKED               │ │ │
│ track_count              │   │     │   - PLAYLIST            │ │ │
│ is_owner                 │   │     │ spotify_playlist_id     │ │ │
│ snapshot_at              │   │     │ explore_item_id (FK)    │ │ │
│                          │   │     │ status                  │ │ │
│ UNIQUE:                  │   │     │ error_message           │ │ │
│  (user_id,               │   │     │ created_at              │ │ │
│   spotify_playlist_id)   │   │     │                         │ │ │
└──────────────────────────┘   │     └─────────────────────────┘ │ │
                               │                                 │ │
                               └─────────────────────────────────┘ │
                                                                   │
                               ┌───────────────────────────────────┘
                               │
                               ▼
                        ┌─────────────┐
                        │   tracks    │
                        └─────────────┘
```

---

## Table Relationships

### Core Entities

```
users (1) ──< friendships (M) >── (1) users
users (1) ──< spotify_accounts (1)
tracks (*) - Shared reference table
```

### New v0.2 Relationships

```
users (1) ──< sotd_posts (M) >── (1) tracks
users (1) ──< listening_events (M) >── (1) tracks
users (1) ──< spotify_playlists_cache (M)
users (1) ──< spotify_save_actions (M) >── (1) tracks

Explore Flow:
users (viewer) (1) ──< explore_items (M)
  └─> source_user_id references users (friend)
  └─> track_id references tracks
  └─> sotd_post_id references sotd_posts (optional)
  └─> listening_event_id references listening_events (optional)

Reactions:
explore_items (1) ──< reactions_v2 (M) >── (1) users
```

---

## Cardinality Legend

- `(1)` = One
- `(M)` = Many
- `(*)` = Referenced by many
- `──<` = One-to-Many
- `>──` = Many-to-One
- `──` = Reference

---

## Foreign Key Summary

| Child Table | Foreign Key | References | On Delete |
|-------------|-------------|------------|-----------|
| `spotify_accounts` | `user_id` | `users.id` | CASCADE |
| `friendships` | `user_id` | `users.id` | CASCADE |
| `friendships` | `friend_id` | `users.id` | CASCADE |
| `sotd_posts` | `user_id` | `users.id` | CASCADE |
| `sotd_posts` | `track_id` | `tracks.id` | CASCADE |
| `listening_events` | `user_id` | `users.id` | CASCADE |
| `listening_events` | `track_id` | `tracks.id` | CASCADE |
| `explore_items` | `viewer_user_id` | `users.id` | CASCADE |
| `explore_items` | `source_user_id` | `users.id` | CASCADE |
| `explore_items` | `track_id` | `tracks.id` | CASCADE |
| `explore_items` | `sotd_post_id` | `sotd_posts.id` | CASCADE |
| `explore_items` | `listening_event_id` | `listening_events.id` | SET NULL |
| `reactions_v2` | `user_id` | `users.id` | CASCADE |
| `reactions_v2` | `explore_item_id` | `explore_items.id` | CASCADE |
| `spotify_playlists_cache` | `user_id` | `users.id` | CASCADE |
| `spotify_save_actions` | `user_id` | `users.id` | CASCADE |
| `spotify_save_actions` | `track_id` | `tracks.id` | CASCADE |
| `spotify_save_actions` | `explore_item_id` | `explore_items.id` | SET NULL |

---

## Data Flow Examples

### 1. User Posts SOTD

```
User Action: "Post Song of the Day"
    │
    ▼
┌────────────────┐
│ Track lookup   │──▶ tracks table (find/create)
└────────────────┘
    │
    ▼
┌────────────────┐
│ Insert SOTD    │──▶ sotd_posts table
└────────────────┘     (user_id, track_id, caption, post_date)
    │
    ▼
Backend: Create explore_items for friends who should see it
```

### 2. Friend Sees SOTD in Explore

```
Request: GET /api/explore/rotation (viewer_user_id = Friend)
    │
    ▼
Backend queries:
├─ Find friend's SOTD posts (today)
├─ Find friends currently listening
├─ Find trending tracks
└─ Create/fetch explore_items for each card
    │
    ▼
For each card:
    ├─ Generate unique explore_item_id
    ├─ Query reactions_v2 for reaction summary
    └─ Return card with explore_item_id
    │
    ▼
Frontend displays single card with:
    - Track info
    - Author/friend info
    - Reaction counts
    - User's reaction (if any)
```

### 3. User Reacts to Card

```
User Action: "Tap FIRE reaction"
    │
    ▼
Frontend sends: POST /api/reactions
    {
      explore_item_id: 123,
      reaction_type: "FIRE"
    }
    │
    ▼
Backend inserts/updates reactions_v2:
    INSERT INTO reactions_v2 (user_id, explore_item_id, reaction_type)
    VALUES (current_user, 123, 'FIRE')
    ON CONFLICT (user_id, explore_item_id)
    DO UPDATE SET reaction_type = 'FIRE'
    │
    ▼
Return updated reaction summary:
    {
      likes: 5,
      fires: 3,
      funnies: 1,
      userReaction: "FIRE"
    }
```

### 4. User Saves Track

```
User Action: "Add to Liked Songs"
    │
    ▼
Frontend sends: POST /api/spotify/save
    {
      track_id: 456,
      destination_type: "LIKED",
      explore_item_id: 123 (optional context)
    }
    │
    ▼
Backend:
    ├─ Call Spotify API to save track
    ├─ Log action in spotify_save_actions
    │   (user_id, track_id, destination_type, status, explore_item_id)
    └─ Return success/error
```

---

## Index Usage Patterns

### Most Common Queries

1. **Get friend SOTD posts**
   ```
   Uses: sotd_posts(post_date DESC)
         sotd_posts(user_id, post_date DESC)
   ```

2. **Get currently listening friends**
   ```
   Uses: listening_events(user_id, event_type, played_at DESC)
   ```

3. **Get explore items for user**
   ```
   Uses: explore_items(viewer_user_id, created_at DESC)
         explore_items(viewer_user_id, type)
   ```

4. **Get reactions for card**
   ```
   Uses: reactions_v2(explore_item_id)
   ```

5. **Get user's playlists**
   ```
   Uses: spotify_playlists_cache(user_id)
   ```

---

## Enum Definitions

### listening_event_type
```sql
'CURRENT'  -- User is listening right now (last 2 min)
'RECENT'   -- User listened recently (last 24h)
```

### explore_item_type
```sql
'FRIEND_CURRENT'  -- Friend listening now
'FRIEND_RECENT'   -- Friend listened recently
'FRIEND_SOTD'     -- Friend posted SOTD
'TRENDING'        -- Popular among friends
```

### reaction_type_v2
```sql
'LIKE'   -- Heart/love reaction
'FIRE'   -- Fire/hot reaction
'FUNNY'  -- Laugh/fun reaction
```

### spotify_save_destination_type
```sql
'LIKED'     -- Save to Liked Songs
'PLAYLIST'  -- Add to specific playlist
```

---

## Storage Estimates

Approximate row growth per 1000 daily active users:

| Table | Daily Growth | 30-Day Size |
|-------|--------------|-------------|
| `sotd_posts` | ~1,000 rows | ~30K rows |
| `listening_events` | ~50K rows | ~1.5M rows |
| `explore_items` | ~20K rows | ~600K rows |
| `reactions_v2` | ~5K rows | ~150K rows |
| `spotify_playlists_cache` | ~500 rows | ~15K rows |
| `spotify_save_actions` | ~2K rows | ~60K rows |

Recommended cleanup:
- `listening_events`: Keep 7 days (CURRENT), 30 days (RECENT)
- `explore_items`: Keep 30 days if no reactions
- Others: Keep indefinitely

---

## Migration Path

```
v0.1 Schema                    v0.2 Schema
═══════════════════════════════════════════════

posts (SOTD)          ───▶      sotd_posts
posts (SEASON)        ───▶      [Removed]
now_playing_snapshots ───▶      listening_events
reactions             ───▶      reactions_v2
                                (NEW target model)
[N/A]                 ───▶      explore_items
                                (NEW)
[N/A]                 ───▶      spotify_playlists_cache
                                (NEW)
[N/A]                 ───▶      spotify_save_actions
                                (NEW)
```

---

## Quick Lookup

Need to find...

- **Who posted this SOTD?** → `sotd_posts.user_id`
- **What track is this?** → `sotd_posts.track_id` → `tracks`
- **Who's listening now?** → `listening_events` WHERE `event_type='CURRENT'` AND `played_at >= now()-2min`
- **What's trending?** → Aggregate `listening_events` by `track_id` in last 24h
- **Who reacted to this card?** → `reactions_v2` WHERE `explore_item_id=?`
- **What did user react to?** → `reactions_v2` WHERE `user_id=?`
- **User's playlists?** → `spotify_playlists_cache` WHERE `user_id=?`

---

For implementation details, see:
- `V0.2_MIGRATION_GUIDE.md` - Full query examples
- `QUICK_REFERENCE.md` - Common queries cheat sheet

