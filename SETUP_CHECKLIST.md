# ✅ Setup Checklist

Use this checklist to ensure everything is ready for testing.

## 🔧 Prerequisites

- [ ] Node.js 18+ installed (`node --version`)
- [ ] pnpm 8+ installed (`pnpm --version`)
- [ ] Supabase account created
- [ ] Spotify Developer account created
- [ ] Xcode installed (for iOS simulator) OR Android Studio (for Android)

## 📦 Installation

- [ ] Run `pnpm install` from project root
- [ ] Verify `backend/node_modules` exists
- [ ] Verify `app/node_modules` exists

## 🗄️ Database Setup

- [ ] Created Supabase project
- [ ] Copied `infra/migrations/001_init.sql` to Supabase SQL Editor
- [ ] Executed migration successfully
- [ ] Verified tables exist (users, spotify_accounts, tracks, posts, etc.)

## 🔐 Environment Variables

### Backend (`backend/.env`)
- [ ] `SUPABASE_URL` - From Supabase project settings
- [ ] `SUPABASE_SERVICE_ROLE_KEY` - From Supabase project settings (API section)
- [ ] `SPOTIFY_CLIENT_ID` - From Spotify dashboard
- [ ] `SPOTIFY_CLIENT_SECRET` - From Spotify dashboard
- [ ] `SPOTIFY_REDIRECT_URI` - `http://127.0.0.1:8080/api/auth/spotify/callback` (use 127.0.0.1, not localhost)
- [ ] `JWT_SECRET` - Random string (min 32 chars)
- [ ] `PORT` - `8080`

### Frontend (`app/.env` - Optional)
- [ ] `EXPO_PUBLIC_API_URL` - `http://localhost:8080` (or your IP for physical device)

## 🎵 Spotify OAuth Setup

- [ ] Created Spotify app in https://developer.spotify.com/dashboard
- [ ] Added redirect URI: `http://127.0.0.1:8080/api/auth/spotify/callback` (use 127.0.0.1, not localhost)
- [ ] Saved Client ID and Client Secret
- [ ] Verified app is in "Development" mode

## 🚀 Testing Backend

- [ ] Backend starts: `pnpm dev:backend`
- [ ] Health check works: http://localhost:8080/health
- [ ] No errors in console
- [ ] Port 8080 is accessible

## 📱 Testing Frontend

- [ ] Frontend starts: `pnpm dev:app`
- [ ] Expo dev server running
- [ ] Can open iOS simulator (`i`) or Android (`a`)
- [ ] App loads without crashes

## 🔄 End-to-End Flow

- [ ] Can sign up with email/password
- [ ] Supabase auth creates user
- [ ] Frontend calls `/api/auth/session` (or needs to be implemented)
- [ ] Receives JWT token
- [ ] Can navigate to Spotify Connect screen
- [ ] Spotify OAuth flow works
- [ ] Redirects back to app with token
- [ ] Token is stored in SecureStore
- [ ] Can access Explore tab
- [ ] Can see feed (even if empty)
- [ ] Can create SOTD post
- [ ] Can add reactions

## 🐛 Known Issues to Fix

### Frontend TODO
- [ ] Implement `/api/auth/session` call after Supabase login/signup
- [ ] Update `LoginScreen.tsx` line 43-46
- [ ] Update `SignupScreen.tsx` (if similar TODO exists)

### Backend Routes
- [x] Legacy route `/auth/spotify` added for compatibility
- [x] Deep link scheme updated to `spotify-social://`

## 📊 Verification Queries

Run these in Supabase SQL Editor to verify setup:

```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check user created
SELECT id, display_name, username FROM users LIMIT 5;

-- Check Spotify account linked
SELECT u.id, u.display_name, sa.spotify_user_id 
FROM users u 
LEFT JOIN spotify_accounts sa ON u.id = sa.user_id;
```

## 🎯 Next Steps After Setup

1. **Add Test Data**:
   - Create friendships between test users
   - Sync Spotify listening history
   - Create some posts

2. **Test Features**:
   - Stories (need friends with listening history)
   - Feed cards (SOTD, Season, Trending)
   - Reactions
   - Spotify actions (save track, create playlist)

3. **Debug Issues**:
   - Check backend logs for API errors
   - Check Expo console for frontend errors
   - Check Supabase logs for database errors

## 📚 Documentation

- **Full Testing Guide**: See `TESTING_GUIDE.md`
- **Quick Start**: See `QUICK_TEST.md`
- **API Routes**: See `API_ROUTES.md`
- **Setup Details**: See `SETUP.md`

---

**Status**: ✅ Ready to test when all items above are checked!

