# Spotify Social Companion App

A TypeScript-first monorepo for building a social companion app for Spotify.

## Structure

- `/app` - Expo React Native frontend
- `/backend` - Node.js + Express API
- `/infra` - SQL migrations and infrastructure configs

## Prerequisites

- Node.js 18.20.0+ (see `.nvmrc`)
- pnpm 8.0.0+

## Quick Start

**📖 For detailed setup instructions, see [SETUP_GUIDE.md](./SETUP_GUIDE.md)**

Quick setup:
1. Install dependencies: `pnpm install`
2. Set up environment variables (see [SETUP_GUIDE.md](./SETUP_GUIDE.md#environment-variables))
3. Run database migrations (see [SETUP_GUIDE.md](./SETUP_GUIDE.md#database-setup))
4. Start development: `pnpm dev:all`

## Development

```bash
# Run frontend
pnpm dev:app

# Run backend
pnpm dev:backend

# Run both
pnpm dev:all
```

## Tech Stack

- **Frontend**: Expo React Native + TypeScript
- **Backend**: Node.js + Express + TypeScript
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth + Spotify OAuth
- **Monorepo**: pnpm workspaces + Turbo

## Documentation

- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Complete local development setup guide
- **[API_ROUTES.md](./API_ROUTES.md)** - API endpoint documentation
- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - Testing instructions
- **[SPOTIFY_OAUTH_SETUP.md](./SPOTIFY_OAUTH_SETUP.md)** - Spotify OAuth configuration

