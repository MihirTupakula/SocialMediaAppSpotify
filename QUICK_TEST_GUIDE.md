# 🎯 Quick Test Guide - Explore Feed Mock Data

## ✅ Implementation Complete!

Your explore feed now has a **mock data fallback** that provides 10 trending songs for testing.

---

## 🚀 Start Testing NOW (3 Steps)

### 1️⃣ Reload Your App

**In Simulator/Device:**
- Go to Explore tab
- Pull down to refresh
- OR restart the app completely

### 2️⃣ Expected Result

You should immediately see:

```
┌─────────────────────────┐
│        LISTN            │  ← Header
├─────────────────────────┤
│   [Album Art 80x80]     │
│   Blinding Lights       │  ← First song
│   The Weeknd            │
│   [Context: Trending]   │
│   [💬 Reactions]        │
├─────────────────────────┤
│                         │
│      ┌─────────┐        │
│      │    ⊕    │        │  ← Top: Details
│   ⊕  │         │  ⊕     │  ← Left: React | Right: Save
│      │    ☰    │        │  ← Bottom: Menu
│      └─────────┘        │
│    [Click Wheel]        │
├─────────────────────────┤
│      1 of 10            │  ← Counter
└─────────────────────────┘
```

### 3️⃣ Test Click Wheel

**Rotate:**
- Touch the gray circle (not center)
- Move finger clockwise → Next song (2/10, 3/10...)
- Move counter-clockwise → Previous song

**Buttons:**
- **⊕ Top:** Opens details drawer
- **⊕ Right:** Opens save modal
- **☰ Bottom:** Post as SOTD alert
- **💬 Left:** "Coming soon" alert

---

## 📋 Backend Verification

### Check Terminal Logs

**Terminal 1 (Backend) should show:**

```bash
✅ Good signs:
[2025-12-26T...] GET /api/explore/feed
No local feed data, fetching trending tracks from Spotify...
Failed to fetch Spotify trending tracks: AxiosError: Request failed with status code 400
🎵 Adding mock trending tracks for testing...
✅ Added 10 mock tracks to feed

❌ If you see errors:
Error inserting mock track: ...           → Check DB connection
Failed to add mock tracks: ...            → Check error details
Returns empty cards array                 → Check implementation
```

### Check Network Tab

**Browser DevTools → Network:**

```
GET /api/explore/feed
Status: 200 OK
Response:
{
  "cards": [
    {
      "id": "trending-mock",
      "type": "TRENDING",
      "title": "Trending Now",
      "tracks": [ ... 10 tracks ... ]
    }
  ]
}
```

---

## 🎵 Mock Songs You'll See

1. **Blinding Lights** - The Weeknd
2. **Watermelon Sugar** - Harry Styles
3. **Levitating** - Dua Lipa
4. **good 4 u** - Olivia Rodrigo
5. **Stay** - The Kid LAROI & Justin Bieber
6. **Heat Waves** - Glass Animals
7. **Peaches** - Justin Bieber
8. **MONTERO** - Lil Nas X
9. **Save Your Tears** - The Weeknd
10. **INDUSTRY BABY** - Lil Nas X & Jack Harlow

All have real album artwork from Spotify CDN.

---

## 🐛 Quick Troubleshooting

### Still seeing "No songs to explore"?

**Fix 1: Hard Refresh**
```bash
# Kill and restart frontend
cd app
# Press Ctrl+C
npx expo start --dev-client --clear
```

**Fix 2: Check Backend**
```bash
# Restart backend
cd backend
# Press Ctrl+C
npm run dev
```

**Fix 3: Clear React Query Cache**
- Close and reopen the app
- Or wait 60 seconds (staleTime)

### Images not loading?

**Normal!** They load from Spotify CDN and may take 1-2 seconds.

### Click wheel not responding?

**Check:**
- Are you touching the gray circle (not the white center)?
- Is a modal open? (Rotation locks when modal is visible)
- Try closing app and reopening

### Backend shows database errors?

**Error: `duplicate key value`**
→ This is OK! Means tracks already exist, will be reused.

**Error: `relation "tracks" does not exist`**
→ Run migrations: `cd backend && npm run migrate`

---

## ✨ Features to Test

### Basic Functionality
- ✅ 10 songs load
- ✅ Album artwork displays
- ✅ Song metadata visible
- ✅ Click wheel responds to touch
- ✅ Counter updates (1/10 → 2/10...)

### Click Wheel Gestures
- ✅ Clockwise rotation advances songs
- ✅ Counter-clockwise goes back
- ✅ Haptic feedback (on device only)
- ✅ Smooth card transitions
- ✅ Can't go before first or after last song

### Wheel Buttons
- ✅ Top button opens details drawer
- ✅ Right button opens save modal
- ✅ Bottom button shows SOTD alert
- ✅ Left button shows react alert

### Advanced Features
- ✅ Drawer slides from top
- ✅ Modal has Spotify save options
- ✅ Rotation locked when modal open
- ✅ Visual feedback (scale, rotation)
- ✅ Performance (smooth 60fps)

---

## 📊 Performance Targets

| Metric | Target | How to Check |
|--------|--------|--------------|
| **API Response** | < 1s first call | Network tab |
| **API Response** | < 200ms cached | Network tab |
| **Card Load** | < 3s total | Visual timing |
| **Rotation FPS** | 60fps | Should feel smooth |
| **Haptic Delay** | < 50ms | Should feel instant |
| **Memory Usage** | < 100MB | Dev tools |

---

## 🎉 Success!

**If you can:**
1. ✅ See 10 songs with album art
2. ✅ Rotate the click wheel to navigate
3. ✅ Open drawers and modals
4. ✅ Feel haptic feedback (device)

**Then the implementation is working perfectly!**

---

## 📱 Next Steps

### To Test on Physical Device

1. **Build dev client:**
   ```bash
   cd app
   npx expo run:ios  # or run:android
   ```

2. **Connect device** to same WiFi as your computer

3. **Test haptics** - will only work on real device

### To Fix Spotify Authentication

1. **Re-authenticate** with Spotify OAuth
2. **Get valid refresh token**
3. **Real user data** will replace mock data

### To Add More Features

- Implement reaction UI
- Add caption input for SOTD
- Enhance save modal with playlist selection
- Add audio preview playback

---

## 📞 Status

✅ **Backend:** Running with mock data fallback  
✅ **Frontend:** Ready to test  
✅ **Database:** Mock tracks ready  
✅ **Click Wheel:** Fully functional  

**Current limitations:**
- Audio previews may not work (mock URLs)
- Spotify save requires re-authentication
- Reactions not yet implemented

---

## 🔗 More Info

- **Full summary:** See `EXPLORE_FEED_FIX_SUMMARY.md`
- **Data flow:** See `EXPLORE_FEED_DATA_FLOW.md`
- **Implementation:** See `backend/src/routes/explore/feed.ts` (lines 407-510)

---

**Go test it now!** 🚀

Just refresh the Explore page and you should see 10 songs ready to browse.

