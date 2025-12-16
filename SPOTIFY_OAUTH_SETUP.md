# 🎵 Spotify OAuth Setup Guide

## ✅ Fixed: Using 127.0.0.1 Instead of localhost

The backend now uses `http://127.0.0.1:8080/api/auth/spotify/callback` to meet Spotify's security requirements.

## 📋 Setup Steps

### 1. Update Spotify App Settings

1. Go to https://developer.spotify.com/dashboard
2. Select your app (or create a new one)
3. Click **"Edit Settings"**
4. In **"Redirect URIs"** section:
   - ❌ **Remove**: `http://localhost:8080/api/auth/spotify/callback` (if present)
   - ✅ **Add**: `http://127.0.0.1:8080/api/auth/spotify/callback`
   - Click **"Add"** and **"Save"**

**Important**: The URI must match **exactly** (including `127.0.0.1` not `localhost`)

### 2. Update Backend Environment

Create or update `backend/.env`:

```bash
# Spotify OAuth Configuration
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8080/api/auth/spotify/callback

# Other required variables
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=your-random-secret-key-min-32-characters
PORT=8080
```

### 3. Verify Configuration

After updating `.env`, restart your backend:

```bash
cd backend
pnpm dev
```

Check the startup logs - you should see:
```
🎵 Spotify redirect URI: http://127.0.0.1:8080/api/auth/spotify/callback
```

### 4. Test the OAuth Flow

1. **Start backend**: `pnpm dev:backend`
2. **Open in browser**: `http://127.0.0.1:8080/api/auth/spotify/login`
3. **Verify redirect URI**: Check the URL in the browser address bar after redirecting to Spotify
   - Should contain: `redirect_uri=http%3A%2F%2F127.0.0.1%3A8080%2Fapi%2Fauth%2Fspotify%2Fcallback`
   - (URL-encoded version of `http://127.0.0.1:8080/api/auth/spotify/callback`)
4. **Authorize the app** on Spotify
5. **Verify callback**: Should redirect back to your app with a token

## 🔍 Verification Checklist

- [ ] Spotify dashboard has `http://127.0.0.1:8080/api/auth/spotify/callback` registered
- [ ] `backend/.env` has `SPOTIFY_REDIRECT_URI=http://127.0.0.1:8080/api/auth/spotify/callback`
- [ ] Backend logs show the correct redirect URI on startup
- [ ] OAuth flow completes without "redirect_uri_mismatch" error
- [ ] Tokens are saved in `spotify_accounts` table

## 🐛 Troubleshooting

### Error: "redirect_uri_mismatch"

**Cause**: The redirect URI in your `.env` doesn't match what's registered in Spotify dashboard.

**Fix**:
1. Check `backend/.env` - ensure `SPOTIFY_REDIRECT_URI` is exactly `http://127.0.0.1:8080/api/auth/spotify/callback`
2. Check Spotify dashboard - ensure the same URI is registered
3. Restart backend after changes
4. Clear browser cache and try again

### Error: "Invalid client"

**Cause**: Client ID or Secret is incorrect.

**Fix**:
1. Verify `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in `.env`
2. Get fresh credentials from Spotify dashboard if needed
3. Restart backend

### Callback Not Reaching Backend

**Cause**: Backend not running or wrong port.

**Fix**:
1. Ensure backend is running on port 8080
2. Test health endpoint: `curl http://127.0.0.1:8080/health`
3. Check firewall/network settings

## 🚀 Production Setup (Future)

When deploying to production, update:

1. **Spotify Dashboard**: Add production redirect URI
   ```
   https://api.mysocialmusicapp.com/api/auth/spotify/callback
   ```

2. **Backend `.env`** (production):
   ```bash
   SPOTIFY_REDIRECT_URI=https://api.mysocialmusicapp.com/api/auth/spotify/callback
   ```

3. **Both URIs can be registered** in Spotify dashboard simultaneously

## 📝 Code Changes Made

✅ **config.ts**: Now exports `env` directly with `SPOTIFY_REDIRECT_URI`  
✅ **routes/auth/spotify.ts**: Uses `env.SPOTIFY_REDIRECT_URI` in both authorize and token exchange  
✅ **services/spotify.ts**: Uses `env` for client credentials  
✅ **index.ts**: Shows redirect URI in startup logs  

All redirect URI references now come from environment variable - no hardcoded values!

## 🔗 Related Files

- `backend/src/config.ts` - Environment configuration
- `backend/src/routes/auth/spotify.ts` - OAuth routes
- `backend/.env` - Your environment variables (not in git)

---

**Status**: ✅ Ready to use with `127.0.0.1` redirect URI!

