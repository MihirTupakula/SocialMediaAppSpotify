# 🧪 End-to-End Testing Guide

This guide will help you test the entire app from backend to frontend on Expo simulator.

## 📋 Prerequisites Checklist

### 1. Database Setup
- [ ] Create a Supabase project at https://supabase.com
- [ ] Run the migration: Copy `infra/migrations/001_init.sql` and execute in Supabase SQL Editor
- [ ] Get your Supabase URL and Service Role Key from Project Settings → API

### 2. Spotify OAuth Setup
- [ ] Go to https://developer.spotify.com/dashboard
- [ ] Create a new app
- [ ] Add redirect URI: `http://127.0.0.1:8080/api/auth/spotify/callback` (use 127.0.0.1, not localhost)
- [ ] Get Client ID and Client Secret
- [ ] **Important**: See `SPOTIFY_OAUTH_SETUP.md` for detailed setup instructions

### 3. Environment Variables

#### Backend `.env` file
Create `backend/.env`:

```bash
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Spotify
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8080/api/auth/spotify/callback

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars

# Port
PORT=8080
```

#### Frontend `.env` file (optional)
Create `app/.env`:

```bash
EXPO_PUBLIC_API_URL=http://localhost:8080
```

**Note**: For Expo simulator, `localhost` works. For physical device, use your computer's IP address (e.g., `http://192.168.1.100:8080`).

## 🚀 Running the Backend

### Option 1: From Root (Recommended)
```bash
# Install dependencies (if not done)
pnpm install

# Run backend only
pnpm dev:backend
```

### Option 2: From Backend Directory
```bash
cd backend
pnpm install
pnpm dev
```

### Verify Backend is Running
```bash
# Test health endpoint
curl http://localhost:8080/health

# Should return: {"status":"ok","timestamp":"..."}
```

## 📱 Running the Frontend (Expo)

### Option 1: From Root
```bash
# Run frontend only
pnpm dev:app
```

### Option 2: From App Directory
```bash
cd app
pnpm install
pnpm dev
```

### Expo Options
When Expo starts, you'll see:
- Press `i` - Open iOS simulator (requires Xcode on Mac)
- Press `a` - Open Android emulator (requires Android Studio)
- Press `w` - Open in web browser
- Scan QR code - Use Expo Go app on your phone

## 🧪 Testing the Full Flow

### Step 1: Test Backend Health
```bash
curl http://localhost:8080/health
```

### Step 2: Create a Test User
1. Open Expo app
2. Navigate to Sign Up
3. Create account with email/password
4. **Important**: After Supabase auth, the frontend should call `/api/auth/session` to get the app JWT

### Step 3: Connect Spotify
1. In the app, tap "Connect Spotify"
2. This should open browser/Spotify login
3. Authorize the app
4. You'll be redirected back with a token
5. The app should store the JWT token

### Step 4: Test Explore Feed
1. Navigate to Explore tab
2. Should see:
   - Stories bar (if you have friends with listening history)
   - Feed cards (SOTD, Season, Trending, etc.)

### Step 5: Test Creating a Post
1. Create a SOTD post
2. Should see it appear in the feed

## 🔍 Manual API Testing

### Get App JWT Token
```bash
# After signing up, call session endpoint
curl -X POST http://localhost:8080/api/auth/session \
  -H "Content-Type: application/json" \
  -d '{
    "supabaseUserId": "your-user-id-from-supabase"
  }'

# Response: {"token":"...","hasSpotify":false}
```

### Test Protected Endpoints
```bash
# Replace YOUR_JWT_TOKEN with the token from above
TOKEN="YOUR_JWT_TOKEN"

# Test explore feed
curl http://localhost:8080/api/explore/feed \
  -H "Authorization: Bearer $TOKEN"

# Test explore stories
curl http://localhost:8080/api/explore/stories \
  -H "Authorization: Bearer $TOKEN"
```

## 🐛 Common Issues & Fixes

### Backend Issues

**Error: "Missing Supabase environment variables"**
- Check `backend/.env` exists and has all required variables
- Restart the backend server

**Error: "User not found in auth.users"**
- Make sure you've run the database migration
- Verify Supabase project is active

**Error: "No Spotify account linked"**
- Complete the Spotify OAuth flow first
- Check `spotify_accounts` table has your user

### Frontend Issues

**"Network request failed" or "Connection refused"**
- Ensure backend is running on port 8080
- Check `EXPO_PUBLIC_API_URL` in `app/.env`
- For physical device, use your computer's IP instead of `localhost`

**"401 Unauthorized"**
- Token might be expired or invalid
- Re-authenticate by logging in again
- Check token is being stored in SecureStore

**Expo won't start**
```bash
cd app
rm -rf node_modules .expo
pnpm install
pnpm dev
```

### Spotify OAuth Issues

**"Invalid redirect URI"**
- Check redirect URI in Spotify dashboard matches exactly: `http://127.0.0.1:8080/api/auth/spotify/callback` (use 127.0.0.1, not localhost)
- No trailing slashes!

**Deep link not working**
- For iOS simulator: Add URL scheme in `app.json`
- For Android: Check `app.json` has proper intent filters
- Test deep link: `myapp://auth/spotify/callback?token=test`

## 📊 Database Verification

### Check Tables Exist
In Supabase SQL Editor:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

Should see:
- users
- spotify_accounts
- tracks
- posts
- reactions
- friendships
- now_playing_snapshots
- game_results
- games

### Check User Created
```sql
SELECT id, display_name, username FROM users LIMIT 10;
```

### Check Spotify Account Linked
```sql
SELECT u.id, u.display_name, sa.spotify_user_id 
FROM users u 
LEFT JOIN spotify_accounts sa ON u.id = sa.user_id;
```

## 🎯 Testing Checklist

- [ ] Backend starts without errors
- [ ] Health endpoint returns 200
- [ ] Can create user via Supabase Auth
- [ ] `/api/auth/session` returns JWT token
- [ ] Spotify OAuth flow completes
- [ ] Spotify account linked in database
- [ ] `/api/explore/stories` returns data (after syncing)
- [ ] `/api/explore/feed` returns cards
- [ ] Can create SOTD post
- [ ] Can create Season post
- [ ] Can add reactions
- [ ] Can save tracks to Spotify
- [ ] Can create playlists

## 🔗 Useful URLs

- Backend Health: http://localhost:8080/health
- Backend API: http://localhost:8080/api/*
- Supabase Dashboard: https://app.supabase.com
- Spotify Dashboard: https://developer.spotify.com/dashboard

## 📝 Next Steps After Testing

1. **Add Friends**: Create friendships in database to see stories
2. **Sync Data**: Trigger Spotify sync by visiting explore endpoints
3. **Test Games**: Add game results to test highlights endpoint
4. **Test Reactions**: Add reactions to posts and tracks
5. **Test Playlists**: Create and manage playlists

## 💡 Tips

- Use `console.log` in backend to debug API calls
- Use React Native Debugger for frontend debugging
- Check Supabase logs for database errors
- Use Postman/Insomnia for API testing
- Enable Expo DevTools for better debugging

Happy testing! 🎉

