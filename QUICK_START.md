# Quick Start Guide

## 🚀 Running the App

Both backend and frontend servers are starting up!

### Backend (Node.js + Express)
- **URL**: http://localhost:8080
- **Health Check**: http://localhost:8080/health
- **Status**: Starting in background...

### Frontend (Expo React Native)
- **Status**: Starting Expo dev server...
- **Options**:
  - Press `i` for iOS simulator
  - Press `a` for Android emulator  
  - Press `w` for web browser
  - Scan QR code with Expo Go app on your phone

## 📱 What to Expect

### First Launch Flow
1. **Onboarding** - 3 Y2K-styled slides
2. **Get Started** - Welcome screen
3. **Auth Choice** - Sign up or Log in
4. **Spotify Connect** - OAuth flow

### Main App (After Auth)
- **Explore Tab** - Stories bar + Feed cards
- **Games Tab** - Coming soon placeholder
- **Profile Tab** - User info + Logout

## 🔍 Testing the Backend

Once backend is running, test endpoints:

```bash
# Health check
curl http://localhost:8080/health

# Explore feed (requires auth token)
curl http://localhost:8080/api/explore/feed \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🐛 Troubleshooting

### Backend won't start?
- Check `.env` file in `backend/` folder
- Ensure Supabase credentials are set
- Check if port 8080 is available: `lsof -i :8080`

### Frontend won't connect?
- Ensure backend is running first
- Check `app/.env` has `EXPO_PUBLIC_API_URL=http://localhost:8080`
- For physical device, use your computer's IP instead of localhost

### Expo not starting?
- Try: `cd app && pnpm install`
- Clear cache: `pnpm run clean`
- Restart: `pnpm run dev`

## 📝 Next Steps

1. **Run Database Migration**
   - Go to Supabase SQL Editor
   - Copy/paste `infra/migrations/001_init.sql`
   - Execute it

2. **Set up Spotify OAuth**
   - Add redirect URI: `http://localhost:8080/auth/spotify/callback`
   - Update `backend/.env` with Spotify credentials

3. **Test the Flow**
   - Sign up → Connect Spotify → Explore feed

## 🎨 Y2K Design

The app uses a retro Y2K aesthetic:
- Win98-style windows with title bars
- Soft pink-blue gradients
- Bold yellow accents
- Chunky emoji icons
- Thick borders and rounded corners

Enjoy exploring! 🎵

