# Critical Fixes Migration Guide

This guide walks you through implementing the critical security and architectural fixes.

## 🚨 Pre-Migration Checklist

### 1. Backup Database
```sql
-- In Supabase SQL Editor, export all tables
-- Or use pg_dump if you have direct access
```

### 2. Generate Encryption Key
```bash
# Generate 256-bit encryption key
openssl rand -hex 32

# Copy the output and add to backend/.env:
SPOTIFY_TOKEN_ENCRYPTION_KEY=<generated-key>
```

### 3. Review Migration SQL
- Open `infra/migrations/002_critical_fixes.sql`
- Review all changes
- Test on a staging database first if possible

## 📋 Migration Steps

### Step 1: Run Database Migration

1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `infra/migrations/002_critical_fixes.sql`
3. Paste and run in SQL Editor
4. Verify all tables created:
   ```sql
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('listening_sessions', 'user_settings', 'tracks_cache');
   ```

### Step 2: Update Environment Variables

Add to `backend/.env`:
```env
# Required for token encryption
SPOTIFY_TOKEN_ENCRYPTION_KEY=<your-64-char-hex-key>

# Optional: Redis for rate limiting (if implementing)
REDIS_URL=redis://localhost:6379
```

### Step 3: Migrate Existing Tokens

If you have existing users with plaintext tokens:

```bash
cd backend
ts-node scripts/migrate-tokens.ts
```

This will:
- Find all accounts with plaintext tokens
- Encrypt them using the encryption key
- Clear plaintext fields
- Report success/error counts

### Step 4: Update Backend Services

The new encrypted service is ready to use. Update imports:

**Before:**
```typescript
import { getSpotifyAccountForUser } from './services/spotify';
```

**After:**
```typescript
import { getSpotifyAccountForUser } from './services/spotify-encrypted';
```

Files that need updating:
- `routes/spotify/actions.ts`
- `services/explore.ts`
- Any other files importing from `services/spotify.ts`

### Step 5: Test Token Flow

1. Connect a new Spotify account → tokens should be encrypted
2. Test token refresh → should work with encrypted tokens
3. Verify tokens are encrypted in database:
   ```sql
   SELECT 
     user_id,
     access_token_encrypted IS NOT NULL as has_encrypted,
     access_token IS NOT NULL as has_plaintext
   FROM spotify_accounts;
   ```

### Step 6: Deploy and Monitor

1. Deploy backend with new code
2. Monitor logs for token refresh errors
3. Check Sentry (if configured) for encryption errors
4. Verify listening sync is working

## 🔍 Verification

### Check Encryption Status
```sql
-- All tokens should be encrypted
SELECT 
  COUNT(*) as total,
  COUNT(access_token_encrypted) as encrypted,
  COUNT(access_token) as plaintext
FROM spotify_accounts;
```

### Check New Tables
```sql
-- Verify new tables exist
SELECT COUNT(*) FROM listening_sessions;
SELECT COUNT(*) FROM user_settings;
SELECT COUNT(*) FROM tracks_cache;
```

### Check RLS Policies
```sql
-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('users', 'posts', 'friendships');
```

## 🐛 Troubleshooting

### "SPOTIFY_TOKEN_ENCRYPTION_KEY not set"
- Add key to `backend/.env`
- Restart backend server
- Key must be exactly 64 hex characters

### "Token refresh fails"
- Check if tokens are encrypted but key is wrong
- Verify encryption key matches the one used to encrypt
- Check backend logs for decryption errors

### "Migration fails on existing data"
- Some constraints might conflict with existing data
- Review error messages
- May need to clean up invalid data first

### "RLS blocking queries"
- RLS policies are strict by default
- Test with service role key (bypasses RLS)
- Adjust policies if needed for your use case

## 📊 Post-Migration

### Monitor These Metrics
- Token refresh success rate
- Listening sync completion rate
- API response times
- Error rates

### Next Steps
1. Implement rate limiting (if not done)
2. Set up background jobs for listening sync
3. Add monitoring (Sentry)
4. Update frontend to use new friend APIs

## ⚠️ Rollback Plan

If migration fails:

1. **Database Rollback:**
   ```sql
   -- Drop new tables (if needed)
   DROP TABLE IF EXISTS listening_sessions;
   DROP TABLE IF EXISTS user_settings;
   
   -- Restore old structure (if you have backup)
   ```

2. **Code Rollback:**
   - Revert to using `services/spotify.ts`
   - Remove encryption key from env
   - Tokens will continue working in plaintext (not recommended)

3. **Data Recovery:**
   - If tokens were encrypted with wrong key, they're lost
   - Users will need to reconnect Spotify
   - Always test on staging first!

## ✅ Success Criteria

Migration is successful when:
- [ ] All new tables exist
- [ ] All tokens are encrypted (or migration script completed)
- [ ] Token refresh works
- [ ] Listening sync works
- [ ] Friend requests work
- [ ] No errors in logs
- [ ] RLS policies are active

## 📞 Support

If you encounter issues:
1. Check backend logs
2. Review Supabase logs
3. Verify environment variables
4. Test with a single user first
5. Check migration SQL for syntax errors

