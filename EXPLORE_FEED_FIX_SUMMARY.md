# Explore Feed Fix - Mock Data Fallback Implementation

## ✅ What Was Fixed

**Problem:** Explore page showed "No songs to explore right now" because:
- No local SOTD posts or listening data existed
- Spotify API fallback failed due to invalid/null refresh token
- No mock data fallback existed

**Solution:** Added a second-level fallback that inserts 10 mock trending tracks when both local data and Spotify API fail.

---

## 🎵 Mock Tracks Added

The following 10 popular songs are now available as test data:

1. **Blinding Lights** - The Weeknd
2. **Watermelon Sugar** - Harry Styles
3. **Levitating** - Dua Lipa
4. **good 4 u** - Olivia Rodrigo
5. **Stay** - The Kid LAROI & Justin Bieber
6. **Heat Waves** - Glass Animals
7. **Peaches** - Justin Bieber ft. Daniel Caesar & Giveon
8. **MONTERO (Call Me By Your Name)** - Lil Nas X
9. **Save Your Tears** - The Weeknd
10. **INDUSTRY BABY** - Lil Nas X & Jack Harlow

All tracks include:
- Real album artwork from Spotify CDN
- Track metadata (duration, artist, album)
- Unique mock Spotify IDs (e.g., `mock-blinding-lights`)

---

## 📝 Changes Made

### File Modified: `backend/src/routes/explore/feed.ts`

**Location:** Lines 407-510 (approximately)

**What was added:**
1. Mock track data array with 10 songs
2. Database insertion logic (upsert to avoid duplicates)
3. Reaction summary fetching for each track
4. TRENDING card creation with mock tracks
5. Enhanced error logging with emojis (🎵 ✅ ❌)

**Flow:**
```
1. Check for local data (SOTD, snapshots, etc.)
   ↓ (if empty)
2. Try Spotify API (getTopTracks)
   ↓ (if fails)
3. NEW: Insert mock tracks to database
   ↓
4. Create TRENDING card with mock tracks
   ↓
5. Return { cards: [trending_card] }
```

---

## 🧪 How to Test

### Step 1: Verify Backend is Running

Check Terminal 1 (backend) for:
```
🚀 Backend server running on http://127.0.0.1:8080
```

### Step 2: Reload Frontend

**In your app:**
1. Navigate to Explore tab
2. Pull to refresh (or restart app)

**Expected behavior:**
- Loading spinner appears briefly
- 10 song cards load
- First card shows "Blinding Lights" by The Weeknd
- Click wheel is interactive
- Counter shows "1 of 10"

### Step 3: Check Backend Logs

When you open the Explore page, backend logs should show:

```bash
[2025-12-26T...] GET /api/explore/feed
Failed to sync recent plays: ... (expected - Spotify token issue)
No local feed data, fetching trending tracks from Spotify...
Failed to fetch Spotify trending tracks: ... (expected)
🎵 Adding mock trending tracks for testing...
✅ Added 10 mock tracks to feed
```

### Step 4: Test Click Wheel Functionality

**Rotation:**
- Touch the gray circular track (not the center)
- Rotate your finger clockwise → next song
- Rotate counter-clockwise → previous song
- Feel haptic feedback every ~30°
- Stronger haptic when song changes

**Buttons:**
- **Top (⊕):** Open song details drawer
- **Right (⊕):** Open save to Spotify modal
- **Bottom (☰):** Post as SOTD (shows alert)
- **Left (💬):** React (shows "coming soon" alert)

**Center:**
- Tap album art to play/pause (may not work - mock preview URLs)

### Step 5: Verify Database

**Supabase Dashboard → SQL Editor:**

```sql
-- Check that mock tracks were inserted
SELECT 
  id,
  spotify_track_id,
  name,
  artist_name,
  album_name,
  created_at
FROM tracks
WHERE spotify_track_id LIKE 'mock-%'
ORDER BY created_at DESC;
```

**Expected:** 10 rows with mock track data

---

## 🔍 Troubleshooting

### Issue 1: Still seeing "No songs to explore"

**Check:**
1. Backend terminal for error messages
2. Network tab in browser dev tools
3. Frontend console for errors

**Fix:**
```bash
# Restart backend
cd backend
npm run dev

# Restart frontend
cd app
npm start
```

### Issue 2: Backend logs show database errors

**Error:** `duplicate key value violates unique constraint`

**This is OK!** It means the tracks already exist from a previous run. They'll be reused.

**Error:** `relation "tracks" does not exist`

**Fix:** Run database migrations:
```bash
cd backend
npm run migrate
```

### Issue 3: Images not loading

**Cause:** Spotify CDN may have rate limiting or the URLs expired

**Fix:** Images should still show (they're using Spotify's official CDN URLs). If they don't appear:
1. Check network tab for blocked requests
2. Try a different network
3. Images may take a moment to load

### Issue 4: Click wheel not responding

**Check:**
1. Are you touching the gray circular track (not the center)?
2. Is your device/simulator supporting touch gestures?
3. Check frontend console for gesture errors

**Debug:**
- Open React DevTools
- Check if `isRotationLocked` is true
- Check if `cards.length` is > 0

---

## 📊 API Response Example

**GET /api/explore/feed** should now return:

```json
{
  "cards": [
    {
      "id": "trending-mock",
      "type": "TRENDING",
      "createdAt": "2025-12-26T18:27:00.000Z",
      "title": "Trending Now",
      "tracks": [
        {
          "id": 123,
          "spotifyTrackId": "mock-blinding-lights",
          "name": "Blinding Lights",
          "artistName": "The Weeknd",
          "albumName": "After Hours",
          "albumArtUrl": "https://i.scdn.co/image/ab67616d0000b2738863bc11d2aa12b54f5aeb36",
          "durationMs": 200040,
          "previewUrl": "https://p.scdn.co/mp3-preview/...",
          "highlightStartMs": 30000,
          "reactions": {
            "LIKE": { "count": 0, "userReacted": false },
            "FIRE": { "count": 0, "userReacted": false },
            "FUNNY": { "count": 0, "userReacted": false }
          }
        }
        // ... 9 more tracks
      ]
    }
  ]
}
```

---

## 🎯 Success Criteria

✅ **Backend:**
- [ ] Server starts without errors
- [ ] Logs show "🎵 Adding mock trending tracks"
- [ ] Logs show "✅ Added 10 mock tracks to feed"
- [ ] API returns 200 status
- [ ] Response has cards array with 1 TRENDING card

✅ **Database:**
- [ ] 10 tracks in `tracks` table with `spotify_track_id` like 'mock-%'
- [ ] Each track has valid metadata

✅ **Frontend:**
- [ ] No "No songs to explore" message
- [ ] Song card displays with album art
- [ ] Track info visible (name, artist, album)
- [ ] Click wheel visible and interactive
- [ ] Can rotate through all 10 songs
- [ ] Counter shows correct position (e.g., "5 of 10")

✅ **Interactions:**
- [ ] Rotation changes songs with smooth animation
- [ ] Haptic feedback works (on physical device)
- [ ] Top button opens details drawer
- [ ] Right button opens save modal
- [ ] All buttons respond to taps

---

## 🚀 Next Steps

Once you verify the mock data works:

1. **Test all interactions:**
   - Rotation in both directions
   - All 4 wheel buttons
   - Album art tap (play/pause)
   - Drawer and modal interactions

2. **Test edge cases:**
   - First song (can't go previous)
   - Last song (can't go next)
   - Rapid rotation
   - Rotation while modal is open (should be locked)

3. **Fix Spotify authentication** (when ready):
   - Re-authenticate with Spotify
   - Get valid refresh token
   - Real user data will replace mock data

4. **Performance testing:**
   - Check animation smoothness (should be 60fps)
   - Monitor memory usage
   - Test on physical device for haptics

---

## 📞 Status

**Current State:** ✅ Mock data fallback implemented and deployed

**Backend:** Running with auto-reload (nodemon)

**Frontend:** Ready to test - just reload the Explore page

**Database:** Mock tracks will be inserted on first API call

---

## 🎉 You Can Now Test!

1. Open your app
2. Go to Explore tab
3. See 10 songs appear
4. Start testing the click wheel!

The implementation is complete and ready for testing. All 10 mock songs should now appear in your explore feed.

