# Setup Guide

## Prerequisites

- Node.js 18.20.0+ (use `nvm use` to switch versions)
- pnpm 8.0.0+ (`npm install -g pnpm`)
- Supabase account and project
- Spotify Developer account and app

## Initial Setup

1. **Install dependencies:**
```bash
pnpm install
```

2. **Set up environment variables:**

   Copy `.env.example` to `.env` at the root:
   ```bash
   cp .env.example .env
   ```

   Fill in your values:
   - `SUPABASE_URL` - Your Supabase project URL
   - `SUPABASE_ANON_KEY` - Your Supabase anonymous key
   - `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key
   - `SPOTIFY_CLIENT_ID` - Your Spotify app client ID
   - `SPOTIFY_CLIENT_SECRET` - Your Spotify app client secret
   - `SPOTIFY_REDIRECT_URI` - Should be `http://localhost:8080/auth/spotify/callback`
   - `JWT_SECRET` - Generate a random secret (e.g., `openssl rand -base64 32`)
   - `PORT` - Backend port (default: 8080)

3. **Set up frontend environment:**

   Copy `app/.env.example` to `app/.env`:
   ```bash
   cp app/.env.example app/.env
   ```

   Update:
   - `EXPO_PUBLIC_API_URL` - Backend URL (default: `http://localhost:8080`)
   - `EXPO_PUBLIC_SUPABASE_URL` - Your Supabase project URL
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anonymous key

4. **Set up Supabase database:**

   - Go to your Supabase project SQL Editor
   - Copy and paste the contents of `infra/migrations/001_initial_schema.sql`
   - Run the migration

5. **Configure Spotify OAuth:**

   - Go to your Spotify app settings: https://developer.spotify.com/dashboard
   - Add redirect URI: `http://localhost:8080/auth/spotify/callback`
   - For production, add your production callback URL

## Running the Application

### Development

**Run both frontend and backend:**
```bash
pnpm dev:all
```

**Run individually:**
```bash
# Frontend only
pnpm dev:app

# Backend only
pnpm dev:backend
```

### Backend

The backend will start on `http://localhost:8080` (or your configured PORT).

Health check: `http://localhost:8080/health`

### Frontend

The Expo app will start and you can:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app on your phone
- Press `w` for web

## Project Structure

```
/spotify-social-app
  /app              # Expo React Native frontend
    /src
      /components   # Reusable components
      /screens      # Screen components
      /navigation   # Navigation setup
      /api          # API client
      /store        # Zustand stores
      /hooks        # Custom hooks
      /types        # TypeScript types
  /backend          # Node.js + Express API
    /src
      /routes       # API route handlers
      /services     # Business logic services
      /middlewares  # Express middlewares
      /utils        # Utility functions
      /types        # TypeScript types
  /infra            # Infrastructure configs
    /migrations     # Database migrations
```

## API Endpoints

All endpoints are prefixed with the base URL (default: `http://localhost:8080`).

### Auth
- `GET /auth/spotify/login` - Initiate Spotify OAuth
- `GET /auth/spotify/callback` - Spotify OAuth callback

### Explore
- `GET /explore/feed` - Get explore feed (stub)
- `GET /explore/stories` - Get stories (stub)

### Reactions
- `POST /reactions/add` - Add reaction (stub)
- `POST /reactions/remove` - Remove reaction (stub)
- `GET /reactions/:postId` - Get reactions for post (stub)

### Spotify Actions
- `POST /spotify/save-track` - Save track (stub)
- `POST /spotify/add-to-playlist` - Add track to playlist (stub)
- `POST /spotify/create-playlist` - Create playlist (stub)
- `GET /spotify/me/playlists` - Get user playlists (stub)

### Games
- `GET /games/daily` - Get daily game (stub)
- `POST /games/daily/result` - Submit game result (stub)
- `GET /explore/game-highlights` - Get game highlights (stub)

### Other
- `GET /track/snippet/:id` - Get track snippet (stub)
- `GET /share/cards` - Get share cards (stub)

## Next Steps

1. Implement Explore feed MVP
2. Connect Supabase auth in frontend
3. Implement real API endpoints
4. Add error handling and loading states
5. Set up testing

## Troubleshooting

### Backend won't start
- Check that all environment variables are set
- Ensure PORT is not already in use
- Check Node.js version matches `.nvmrc`

### Frontend won't connect to backend
- Ensure `EXPO_PUBLIC_API_URL` matches backend URL
- Check backend is running
- For physical device, use your computer's IP address instead of `localhost`

### Spotify OAuth not working
- Verify redirect URI matches exactly in Spotify dashboard
- Check `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` are correct
- Ensure callback URL is accessible

### Database errors
- Verify Supabase credentials are correct
- Check that migrations have been run
- Ensure tables exist in Supabase dashboard

