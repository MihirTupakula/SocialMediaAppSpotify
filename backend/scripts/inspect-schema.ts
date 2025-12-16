#!/usr/bin/env ts-node
/**
 * Database Schema Inspector
 * 
 * Inspects database schema by querying tables and inferring structure
 */

import { createClient } from '@supabase/supabase-js';
import { config } from '../src/config';

const supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey);

// Known tables from our schema
const KNOWN_TABLES = [
  'users',
  'spotify_accounts',
  'tracks_cache',
  'posts',
  'reactions',
  'friendships',
  'listening_sessions',
  'user_settings',
  'now_playing_snapshots',
  'game_results',
  'games'
];

function inferType(value: any): string {
  if (value === null) return 'NULL';
  if (typeof value === 'string') {
    // Check if it's a UUID
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
      return 'UUID';
    }
    // Check if it's a timestamp
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
      return 'TIMESTAMPTZ';
    }
    return 'TEXT';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'INTEGER' : 'NUMERIC';
  }
  if (typeof value === 'boolean') {
    return 'BOOLEAN';
  }
  if (Array.isArray(value)) {
    return 'ARRAY';
  }
  if (typeof value === 'object') {
    return 'JSONB';
  }
  return 'UNKNOWN';
}

async function inspectSchema() {
  console.log('🔍 Inspecting database schema...\n');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('TABLE STRUCTURE OVERVIEW');
  console.log('═══════════════════════════════════════════════════════════════\n');

  const tableCounts: Record<string, number> = {};

  for (const tableName of KNOWN_TABLES) {
    try {
      // Try to get one row to infer structure
      const { data, error, count } = await supabase
        .from(tableName)
        .select('*', { count: 'exact' })
        .limit(1);

      if (error) {
        // Table might not exist or have RLS blocking
        console.log(`\n📊 TABLE: ${tableName.toUpperCase()}`);
        console.log('─'.repeat(60));
        console.log('  ⚠️  Table not accessible or does not exist');
        continue;
      }

      tableCounts[tableName] = count || 0;

      console.log(`\n📊 TABLE: ${tableName.toUpperCase()}`);
      console.log('─'.repeat(60));

      if (data && data.length > 0) {
        const sampleRow = data[0];
        const columns = Object.keys(sampleRow);
        
        columns.forEach((col, idx) => {
          const value = sampleRow[col];
          const type = inferType(value);
          const isNull = value === null ? ' (NULL)' : '';
          
          console.log(`  ${(idx + 1).toString().padStart(2)}. ${col.padEnd(30)} ${type.padEnd(15)}${isNull}`);
        });
      } else {
        console.log(`  (Table exists but is empty - ${count || 0} rows)`);
        
        // Try to get column info from a different method
        // We can't easily get schema info via Supabase JS client
        // User should run the SQL inspector in Supabase SQL Editor
      }
    } catch (e: any) {
      console.log(`\n📊 TABLE: ${tableName.toUpperCase()}`);
      console.log('─'.repeat(60));
      console.log(`  ❌ Error: ${e.message}`);
    }
  }

  // Summary
  console.log('\n\n═══════════════════════════════════════════════════════════════');
  console.log('TABLE ROW COUNTS SUMMARY');
  console.log('═══════════════════════════════════════════════════════════════\n');

  Object.entries(tableCounts).forEach(([table, count]) => {
    console.log(`  ${table.padEnd(25)} ${count.toString().padStart(10)} rows`);
  });

  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('💡 For detailed schema information:');
  console.log('   1. Go to Supabase SQL Editor');
  console.log('   2. Open infra/schema_inspector.sql');
  console.log('   3. Run OPTION 3 (Formatted Text Output)');
  console.log('   4. Check the Messages tab for formatted results');
  console.log('═══════════════════════════════════════════════════════════════\n');
}

// Run the inspection
inspectSchema().catch((error) => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});

