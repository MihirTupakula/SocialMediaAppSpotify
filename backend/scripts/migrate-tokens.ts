/**
 * Token Migration Script
 * 
 * This script migrates plaintext Spotify tokens to encrypted format.
 * 
 * Usage:
 * 1. Set SPOTIFY_TOKEN_ENCRYPTION_KEY in .env
 * 2. Run: ts-node scripts/migrate-tokens.ts
 * 
 * WARNING: This script modifies production data. Run on a backup first!
 */

import { supabaseAdmin } from '../src/services/supabase';
import { encryptToken } from '../src/services/token-encryption';
import { env } from '../src/config';

async function migrateTokens() {
  console.log('🔐 Starting token migration...');
  
  if (!env.SPOTIFY_TOKEN_ENCRYPTION_KEY) {
    console.error('❌ SPOTIFY_TOKEN_ENCRYPTION_KEY not set in environment');
    console.error('   Generate with: openssl rand -hex 32');
    process.exit(1);
  }
  
  // Get all accounts with plaintext tokens
  const { data: accounts, error } = await supabaseAdmin
    .from('spotify_accounts')
    .select('user_id, access_token, refresh_token')
    .not('access_token', 'is', null)
    .is('access_token_encrypted', null);
  
  if (error) {
    console.error('❌ Error fetching accounts:', error);
    process.exit(1);
  }
  
  if (!accounts || accounts.length === 0) {
    console.log('✅ No plaintext tokens found. Migration not needed.');
    return;
  }
  
  console.log(`📦 Found ${accounts.length} accounts with plaintext tokens`);
  console.log('🔄 Starting encryption...');
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const account of accounts) {
    try {
      if (!account.access_token || !account.refresh_token) {
        console.warn(`⚠️  Skipping account ${account.user_id}: missing tokens`);
        continue;
      }
      
      // Encrypt tokens
      const encryptedAccess = encryptToken(account.access_token);
      const encryptedRefresh = encryptToken(account.refresh_token);
      
      // Update account with encrypted tokens
      const { error: updateError } = await supabaseAdmin
        .from('spotify_accounts')
        .update({
          access_token_encrypted: encryptedAccess.encrypted,
          access_token_iv: encryptedAccess.iv,
          access_token_tag: encryptedAccess.tag,
          refresh_token_encrypted: encryptedRefresh.encrypted,
          refresh_token_iv: encryptedRefresh.iv,
          refresh_token_tag: encryptedRefresh.tag,
          // Clear plaintext fields
          access_token: null,
          refresh_token: null,
        })
        .eq('user_id', account.user_id);
      
      if (updateError) {
        console.error(`❌ Failed to migrate account ${account.user_id}:`, updateError.message);
        errorCount++;
      } else {
        successCount++;
        if (successCount % 10 === 0) {
          console.log(`   Migrated ${successCount}/${accounts.length} accounts...`);
        }
      }
    } catch (error: any) {
      console.error(`❌ Error migrating account ${account.user_id}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n✅ Migration complete!');
  console.log(`   Success: ${successCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log(`   Total: ${accounts.length}`);
  
  if (errorCount > 0) {
    console.warn('\n⚠️  Some accounts failed to migrate. Review errors above.');
    process.exit(1);
  }
}

// Run migration
migrateTokens()
  .then(() => {
    console.log('\n🎉 All tokens migrated successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  });

