# ⚡ Quick Test Guide

## 🚀 Start Everything in 3 Steps

### 1. Setup Environment (One-time)

Create `backend/.env`:
```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8080/api/auth/spotify/callback
JWT_SECRET=your-random-secret-key-min-32-characters
PORT=8080
```

### 2. Run Backend
```bash
# From project root
pnpm dev:backend

# Or from backend directory
cd backend && pnpm dev
```

**Verify**: Open http://localhost:8080/health - should see `{"status":"ok"}`

### 3. Run Frontend
```bash
# From project root
pnpm dev:app

# Or from app directory  
cd app && pnpm dev
```

**Then press `i` for iOS simulator or `a` for Android**

## ✅ Test Flow

1. **Sign Up** → Create account
2. **Connect Spotify** → Authorize app
3. **Explore Tab** → See feed and stories
4. **Create Post** → Test SOTD or Season

## 🐛 Quick Fixes

**Backend won't start?**
- Check `backend/.env` exists
- Check port 8080 is free: `lsof -i :8080`

**Frontend can't connect?**
- Ensure backend is running first
- Check console for API errors

**Spotify OAuth fails?**
- Verify redirect URI in Spotify dashboard: `http://127.0.0.1:8080/api/auth/spotify/callback` (must use 127.0.0.1, not localhost)
- Check deep link scheme matches: `spotify-social://auth/spotify/callback`
- See `SPOTIFY_OAUTH_SETUP.md` for troubleshooting

## 📝 Database Setup

Run this in Supabase SQL Editor:
```sql
-- Copy contents of infra/migrations/001_init.sql
-- Paste and execute
```

That's it! 🎉

