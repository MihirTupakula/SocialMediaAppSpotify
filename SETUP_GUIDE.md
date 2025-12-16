# 🚀 Local Development Setup Guide

Complete guide for setting up and developing the Spotify Social Companion App locally.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Environment Variables](#environment-variables)
4. [Database Setup](#database-setup)
5. [Spotify OAuth Configuration](#spotify-oauth-configuration)
6. [Running the Application](#running-the-application)
7. [Development Workflow](#development-workflow)
8. [Testing](#testing)
9. [Troubleshooting](#troubleshooting)
10. [Project Structure](#project-structure)

---

## Prerequisites

### Required Software

- **Node.js** 18.20.0+ (check `.nvmrc` for exact version)
- **pnpm** 8.0.0+ (package manager)
- **Git** (version control)
- **Supabase Account** (free tier works)
- **Spotify Developer Account** (free)

### Optional but Recommended

- **Xcode** (for iOS Simulator on Mac)
- **Android Studio** (for Android Emulator)
- **VS Code** or **Cursor** (IDE)
- **Postman** or **Insomnia** (API testing)

### Install Node.js and pnpm

```bash
# Install Node.js (using nvm recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18.20.0
nvm use 18.20.0

# Install pnpm
npm install -g pnpm
```

---

## Initial Setup

### 1. Clone the Repository

```bash
git clone https://github.com/MihirTupakula/SocialMediaAppSpotify.git
cd SocialMediaAppSpotify
```

### 2. Install Dependencies

```bash
# Install all dependencies (frontend, backend, shared)
pnpm install
```

This will install dependencies for:
- Root workspace
- `app/` (Expo React Native frontend)
- `backend/` (Node.js Express API)
- `shared/` (Shared TypeScript types)

### 3. Verify Installation

```bash
# Check Node version
node --version  # Should be 18.20.0+

# Check pnpm version
pnpm --version  # Should be 8.0.0+

# Verify dependencies installed
pnpm list --depth=0
```

---

## Environment Variables

### Backend Environment Variables

Create `backend/.env` file:

```bash
cd backend
touch .env
```

Add the following variables:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Spotify OAuth Configuration
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8080/api/auth/spotify/callback

# JWT Secret (generate a random 32+ character string)
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-long

# Token Encryption Key (optional, for production)
# Generate with: openssl rand -hex 32
SPOTIFY_TOKEN_ENCRYPTION_KEY=your-64-character-hex-encryption-key

# Server Port
PORT=8080
```

**How to get these values:**

1. **SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY**
   - Go to [Supabase Dashboard](https://app.supabase.com)
   - Create a new project (or use existing)
   - Go to Project Settings → API
   - Copy "Project URL" → `SUPABASE_URL`
   - Copy "service_role" key → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ Keep this secret!)

2. **SPOTIFY_CLIENT_ID & SPOTIFY_CLIENT_SECRET**
   - Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   - Create a new app
   - Copy "Client ID" → `SPOTIFY_CLIENT_ID`
   - Click "Show client secret" → Copy → `SPOTIFY_CLIENT_SECRET`

3. **JWT_SECRET**
   - Generate a random string (32+ characters)
   - Example: `openssl rand -base64 32`

4. **SPOTIFY_TOKEN_ENCRYPTION_KEY** (Optional)
   - Generate: `openssl rand -hex 32`
   - This encrypts Spotify tokens in the database (recommended for production)

### Frontend Environment Variables

Create `app/.env` file:

```bash
cd app
touch .env
```

Add the following variables:

```env
# Backend API URL
EXPO_PUBLIC_API_URL=http://127.0.0.1:8080

# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

**How to get these values:**

1. **EXPO_PUBLIC_SUPABASE_URL**
   - Same as `SUPABASE_URL` in backend `.env`

2. **EXPO_PUBLIC_SUPABASE_ANON_KEY**
   - Go to Supabase Dashboard → Project Settings → API
   - Copy "anon" or "public" key → `EXPO_PUBLIC_SUPABASE_ANON_KEY`

**Note:** For physical device testing, replace `127.0.0.1` with your computer's local IP address (e.g., `http://192.168.1.100:8080`).

---

## Database Setup

### 1. Run Initial Schema Migration

1. Go to [Supabase Dashboard](https://app.supabase.com) → Your Project
2. Navigate to **SQL Editor**
3. Open `infra/migrations/001_initial_schema.sql`
4. Copy the entire file contents
5. Paste into SQL Editor
6. Click **Run** (or press Cmd/Ctrl + Enter)

This creates the initial database tables:
- `users`
- `spotify_accounts`
- `tracks`
- `posts`
- `reactions`
- `friendships`
- `now_playing_snapshots`
- `game_results`

### 2. Run Critical Fixes Migration

1. In Supabase SQL Editor, open `infra/migrations/002_critical_fixes.sql`
2. Copy the entire file contents
3. Paste into SQL Editor
4. Click **Run**

This migration:
- Adds token encryption fields
- Creates new tables (`listening_sessions`, `user_settings`, `tracks_cache`)
- Restructures existing tables
- Adds indexes and RLS policies

**Important:** Check the output messages for any warnings or errors. The migration includes diagnostic output.

### 3. Verify Database Setup

Run the schema inspector to verify:

```bash
cd backend
pnpm inspect-schema
```

Or manually check in Supabase:
- Go to **Table Editor**
- Verify all tables exist
- Check that tables have the expected columns

---

## Spotify OAuth Configuration

### 1. Configure Redirect URI in Spotify Dashboard

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Select your app
3. Click **Edit Settings**
4. Under **Redirect URIs**, add:
   ```
   http://127.0.0.1:8080/api/auth/spotify/callback
   ```
5. Click **Add**
6. Click **Save**

**⚠️ Critical:** The redirect URI must match **exactly**:
- ✅ `http://127.0.0.1:8080/api/auth/spotify/callback`
- ❌ `http://localhost:8080/api/auth/spotify/callback` (won't work!)

### 2. Verify App Configuration

In Spotify Dashboard, ensure:
- **App name** is set
- **App description** is set
- **Redirect URIs** includes the exact URI above
- **Client ID** and **Client Secret** are copied to `backend/.env`

### 3. Deep Link Configuration

The app uses the deep link scheme: `spotify-social://`

This is already configured in `app/app.json`. No additional setup needed.

---

## Running the Application

### Option 1: Run Both Frontend and Backend (Recommended)

```bash
# From project root
pnpm dev:all
```

This starts:
- Backend server on `http://127.0.0.1:8080`
- Expo dev server for frontend

### Option 2: Run Separately

**Terminal 1 - Backend:**
```bash
cd backend
pnpm dev
```

**Terminal 2 - Frontend:**
```bash
cd app
pnpm dev
```

### Verify Backend is Running

```bash
# Test health endpoint
curl http://127.0.0.1:8080/health

# Should return:
# {"status":"ok","timestamp":"2024-..."}
```

### Start Frontend on Simulator/Device

When Expo starts, you'll see options:
- Press `i` - Open iOS Simulator (requires Xcode)
- Press `a` - Open Android Emulator (requires Android Studio)
- Press `w` - Open in web browser
- Scan QR code - Use Expo Go app on your phone

---

## Development Workflow

### Project Structure

```
SocialMediaAppSpotify/
├── app/                    # Expo React Native frontend
│   ├── src/
│   │   ├── screens/        # Screen components
│   │   ├── components/     # Reusable components
│   │   ├── navigation/     # Navigation setup
│   │   ├── hooks/         # Custom React hooks
│   │   ├── api/           # API client
│   │   └── theme/         # Design system
│   └── package.json
├── backend/                # Node.js Express API
│   ├── src/
│   │   ├── routes/         # API route handlers
│   │   ├── services/      # Business logic
│   │   ├── middlewares/   # Express middlewares
│   │   └── config.ts      # Configuration
│   └── package.json
├── shared/                  # Shared TypeScript types
│   └── types/
├── infra/                   # Infrastructure
│   └── migrations/         # SQL migrations
└── package.json            # Root workspace config
```

### Common Development Tasks

**Add a new API endpoint:**
1. Create route in `backend/src/routes/`
2. Add route to `backend/src/index.ts`
3. Update `API_ROUTES.md` with documentation

**Add a new screen:**
1. Create screen in `app/src/screens/`
2. Add route to navigation in `app/src/navigation/`
3. Update types if needed

**Run database migration:**
1. Create SQL file in `infra/migrations/`
2. Run in Supabase SQL Editor
3. Test migration with schema inspector

**Test API endpoints:**
```bash
# Using curl
curl http://127.0.0.1:8080/health

# With authentication
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  http://127.0.0.1:8080/api/explore/feed
```

### Code Style

- **TypeScript**: Strict mode enabled
- **Linting**: ESLint configured
- **Formatting**: Prettier configured
- Run `pnpm lint` to check code style

---

## Testing

### Backend Testing

```bash
# Test health endpoint
curl http://127.0.0.1:8080/health

# Test with authentication (after getting JWT)
curl -H "Authorization: Bearer YOUR_JWT" \
  http://127.0.0.1:8080/api/explore/feed
```

### Frontend Testing

1. **Manual Testing:**
   - Sign up / Login flow
   - Spotify OAuth connection
   - Explore feed
   - Creating posts
   - Reactions

2. **API Testing:**
   - Use Postman or Insomnia
   - Import API routes from `API_ROUTES.md`
   - Test with real JWT tokens

### End-to-End Flow

1. **Sign Up:**
   - Open app → Sign Up
   - Enter email/password
   - App should create user profile and get JWT

2. **Connect Spotify:**
   - Tap "Connect with Spotify"
   - WebView should open
   - Authorize on Spotify
   - Should redirect back and store token

3. **Explore Feed:**
   - Navigate to Explore tab
   - Should see feed cards (may be empty initially)
   - Should see stories (if friends have listening data)

---

## Troubleshooting

### Backend Won't Start

**Error: "Missing environment variables"**
- Check `backend/.env` exists
- Verify all required variables are set
- Restart backend server

**Error: "Port 8080 already in use"**
```bash
# Find process using port 8080
lsof -i :8080

# Kill the process
kill -9 <PID>

# Or change PORT in backend/.env
```

**Error: "Invalid Supabase credentials"**
- Verify `SUPABASE_URL` is correct
- Verify `SUPABASE_SERVICE_ROLE_KEY` is the service_role key (not anon key)
- Check Supabase project is active

### Frontend Won't Connect to Backend

**Error: "Network request failed"**
- Verify backend is running: `curl http://127.0.0.1:8080/health`
- Check `EXPO_PUBLIC_API_URL` in `app/.env`
- For physical device, use computer's IP address instead of `127.0.0.1`

**Error: "Invalid URL" when connecting Spotify**
- This should be fixed with WebView implementation
- Verify backend is running
- Check backend logs for errors

### Spotify OAuth Issues

**Error: "invalid_grant"**
- Authorization code expired (codes expire quickly)
- Try connecting again
- Verify redirect URI matches exactly in Spotify dashboard

**Error: "redirect_uri_mismatch"**
- Verify redirect URI in Spotify dashboard matches exactly:
  - `http://127.0.0.1:8080/api/auth/spotify/callback`
- Check `SPOTIFY_REDIRECT_URI` in `backend/.env`

**WebView closes immediately**
- Check backend logs for errors
- Verify backend is accessible
- Check network connectivity

### Database Issues

**Migration fails**
- Check Supabase SQL Editor error messages
- Verify you're running migrations in order (001, then 002)
- Check if tables already exist (migrations use `IF NOT EXISTS`)

**"Column does not exist" errors**
- Run `002_critical_fixes.sql` migration
- Check migration output for warnings
- Verify migration completed successfully

### Expo Issues

**Metro bundler cache issues**
```bash
cd app
rm -rf .expo node_modules/.cache
pnpm expo start --clear
```

**Simulator won't open**
- Verify Xcode is installed (for iOS)
- Verify Android Studio is installed (for Android)
- Try: `pnpm expo start --ios` or `--android`

---

## Project Structure

### Key Files

**Backend:**
- `backend/src/index.ts` - Express app entry point
- `backend/src/config.ts` - Environment configuration
- `backend/src/routes/` - API route handlers
- `backend/src/services/` - Business logic

**Frontend:**
- `app/App.tsx` - App entry point
- `app/src/navigation/` - Navigation setup
- `app/src/screens/` - Screen components
- `app/src/api/client.ts` - API client configuration

**Shared:**
- `shared/types/api.ts` - API type definitions
- `shared/types/index.ts` - Shared types

**Infrastructure:**
- `infra/migrations/` - SQL migration files
- `infra/schema_inspector.sql` - Database schema inspection tool

### Important Configuration Files

- `package.json` - Root workspace config
- `turbo.json` - Turbo monorepo configuration
- `pnpm-workspace.yaml` - pnpm workspace configuration
- `app/app.json` - Expo app configuration
- `backend/tsconfig.json` - Backend TypeScript config
- `app/tsconfig.json` - Frontend TypeScript config

---

## Next Steps

1. **Read API Documentation:**
   - See `API_ROUTES.md` for all available endpoints

2. **Read Testing Guide:**
   - See `TESTING_GUIDE.md` for testing instructions

3. **Read Spotify OAuth Setup:**
   - See `SPOTIFY_OAUTH_SETUP.md` for detailed OAuth configuration

4. **Explore the Codebase:**
   - Start with `app/App.tsx` and `backend/src/index.ts`
   - Follow the navigation flow
   - Check API routes to understand data flow

5. **Set Up Your Development Environment:**
   - Configure your IDE (VS Code/Cursor)
   - Install recommended extensions (ESLint, Prettier)
   - Set up debugging (optional)

---

## Getting Help

If you encounter issues:

1. **Check Logs:**
   - Backend: Check terminal where `pnpm dev:backend` is running
   - Frontend: Check Expo terminal and React Native debugger

2. **Check Documentation:**
   - `README.md` - Project overview
   - `API_ROUTES.md` - API documentation
   - `TESTING_GUIDE.md` - Testing instructions

3. **Common Issues:**
   - See [Troubleshooting](#troubleshooting) section above
   - Check GitHub issues (if any)

4. **Database Issues:**
   - Run schema inspector: `cd backend && pnpm inspect-schema`
   - Check Supabase dashboard for table structure

---

## Quick Reference

### Essential Commands

```bash
# Install dependencies
pnpm install

# Run backend
pnpm dev:backend
# or
cd backend && pnpm dev

# Run frontend
pnpm dev:app
# or
cd app && pnpm dev

# Run both
pnpm dev:all

# Check backend health
curl http://127.0.0.1:8080/health

# Inspect database schema
cd backend && pnpm inspect-schema

# Clear Expo cache
cd app && rm -rf .expo node_modules/.cache && pnpm expo start --clear
```

### Important URLs

- **Backend API:** http://127.0.0.1:8080
- **Health Check:** http://127.0.0.1:8080/health
- **Spotify OAuth Login:** http://127.0.0.1:8080/api/auth/spotify/login
- **Supabase Dashboard:** https://app.supabase.com
- **Spotify Developer Dashboard:** https://developer.spotify.com/dashboard

---

## Environment Checklist

Before starting development, verify:

- [ ] Node.js 18.20.0+ installed
- [ ] pnpm 8.0.0+ installed
- [ ] Dependencies installed (`pnpm install`)
- [ ] `backend/.env` created with all required variables
- [ ] `app/.env` created with all required variables
- [ ] Supabase project created and configured
- [ ] Database migrations run (001 and 002)
- [ ] Spotify app created in Developer Dashboard
- [ ] Spotify redirect URI configured correctly
- [ ] Backend starts without errors
- [ ] Frontend starts without errors
- [ ] Health check endpoint works
- [ ] Can sign up/login in app
- [ ] Can connect Spotify account

---

**Happy Coding! 🚀**

If you have questions or run into issues, refer to the troubleshooting section or check the other documentation files.

