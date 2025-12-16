-- ============================================================================
-- DATABASE SCHEMA INSPECTOR
-- ============================================================================
-- Purpose: Generate a complete overview of all tables and their columns
-- Output: Comprehensive schema documentation with types, constraints, and relationships
-- Usage: Run this in Supabase SQL Editor or any PostgreSQL client
-- ============================================================================

-- ============================================================================
-- OPTION 1: SIMPLE TABLE AND COLUMN LIST
-- ============================================================================
-- Use this for a quick overview

SELECT 
  t.table_name,
  c.column_name,
  c.data_type,
  c.is_nullable,
  c.column_default,
  c.character_maximum_length,
  c.numeric_precision,
  c.numeric_scale
FROM information_schema.tables t
JOIN information_schema.columns c 
  ON t.table_name = c.table_name 
  AND t.table_schema = c.table_schema
WHERE t.table_schema = 'public'
  AND t.table_type = 'BASE TABLE'
ORDER BY t.table_name, c.ordinal_position;

-- ============================================================================
-- OPTION 2: DETAILED SCHEMA WITH CONSTRAINTS
-- ============================================================================
-- Use this for a comprehensive analysis including primary keys, foreign keys, etc.

WITH table_info AS (
  SELECT 
    t.table_name,
    c.column_name,
    c.ordinal_position,
    c.data_type,
    c.is_nullable,
    c.column_default,
    c.character_maximum_length,
    c.numeric_precision,
    c.numeric_scale,
    c.udt_name -- PostgreSQL specific type
  FROM information_schema.tables t
  JOIN information_schema.columns c 
    ON t.table_name = c.table_name 
    AND t.table_schema = c.table_schema
  WHERE t.table_schema = 'public'
    AND t.table_type = 'BASE TABLE'
),
primary_keys AS (
  SELECT 
    tc.table_name,
    kcu.column_name,
    'PRIMARY KEY' as constraint_type
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  WHERE tc.constraint_type = 'PRIMARY KEY'
    AND tc.table_schema = 'public'
),
foreign_keys AS (
  SELECT 
    tc.table_name,
    kcu.column_name,
    'FOREIGN KEY → ' || ccu.table_name || '(' || ccu.column_name || ')' as constraint_type
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
),
unique_constraints AS (
  SELECT 
    tc.table_name,
    kcu.column_name,
    'UNIQUE' as constraint_type
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  WHERE tc.constraint_type = 'UNIQUE'
    AND tc.table_schema = 'public'
),
check_constraints AS (
  SELECT 
    tc.table_name,
    cc.check_clause,
    tc.constraint_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.check_constraints cc
    ON tc.constraint_name = cc.constraint_name
  WHERE tc.constraint_type = 'CHECK'
    AND tc.table_schema = 'public'
)
SELECT 
  ti.table_name,
  ti.column_name,
  ti.ordinal_position,
  ti.data_type,
  CASE 
    WHEN ti.character_maximum_length IS NOT NULL 
    THEN ti.data_type || '(' || ti.character_maximum_length || ')'
    WHEN ti.numeric_precision IS NOT NULL 
    THEN ti.data_type || '(' || ti.numeric_precision || ',' || COALESCE(ti.numeric_scale, 0) || ')'
    ELSE ti.data_type
  END as full_type,
  ti.is_nullable,
  ti.column_default,
  COALESCE(pk.constraint_type, '') as primary_key,
  COALESCE(fk.constraint_type, '') as foreign_key,
  COALESCE(uk.constraint_type, '') as unique_constraint
FROM table_info ti
LEFT JOIN primary_keys pk 
  ON ti.table_name = pk.table_name 
  AND ti.column_name = pk.column_name
LEFT JOIN foreign_keys fk 
  ON ti.table_name = fk.table_name 
  AND ti.column_name = fk.column_name
LEFT JOIN unique_constraints uk 
  ON ti.table_name = uk.table_name 
  AND ti.column_name = uk.column_name
ORDER BY ti.table_name, ti.ordinal_position;

-- ============================================================================
-- OPTION 3: FORMATTED TEXT OUTPUT (HUMAN READABLE)
-- ============================================================================
-- Use this to generate a readable schema documentation

DO $$
DECLARE
  table_rec RECORD;
  column_rec RECORD;
  constraint_rec RECORD;
  index_rec RECORD;
  has_constraints BOOLEAN;
  has_indexes BOOLEAN;
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'DATABASE SCHEMA DOCUMENTATION';
  RAISE NOTICE 'Generated: %', NOW();
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '';
  
  -- Loop through all tables
  FOR table_rec IN 
    SELECT 
      t.table_name,
      obj_description(('"' || t.table_schema || '"."' || t.table_name || '"')::regclass) as table_comment,
      (SELECT COUNT(*) FROM information_schema.columns c 
       WHERE c.table_name = t.table_name AND c.table_schema = 'public') as column_count
    FROM information_schema.tables t
    WHERE t.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
    ORDER BY t.table_name
  LOOP
    RAISE NOTICE '============================================================================';
    RAISE NOTICE 'TABLE: %', table_rec.table_name;
    RAISE NOTICE '============================================================================';
    
    IF table_rec.table_comment IS NOT NULL THEN
      RAISE NOTICE 'Description: %', table_rec.table_comment;
    END IF;
    
    RAISE NOTICE 'Columns: %', table_rec.column_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Column Details:';
    RAISE NOTICE '----------------------------------------------------------------------------';
    
    -- Loop through columns
    FOR column_rec IN
      SELECT 
        c.column_name,
        c.ordinal_position,
        c.data_type,
        c.character_maximum_length,
        c.numeric_precision,
        c.numeric_scale,
        c.is_nullable,
        c.column_default,
        c.udt_name,
        -- Check if primary key
        CASE WHEN EXISTS (
          SELECT 1 FROM information_schema.table_constraints tc
          JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name
          WHERE tc.table_name = table_rec.table_name
            AND kcu.column_name = c.column_name
            AND tc.constraint_type = 'PRIMARY KEY'
        ) THEN 'PK' ELSE '' END as is_pk,
        -- Check if foreign key
        (SELECT 'FK → ' || ccu.table_name || '(' || ccu.column_name || ')'
         FROM information_schema.table_constraints tc
         JOIN information_schema.key_column_usage kcu
           ON tc.constraint_name = kcu.constraint_name
         JOIN information_schema.constraint_column_usage ccu
           ON ccu.constraint_name = tc.constraint_name
         WHERE tc.table_name = table_rec.table_name
           AND kcu.column_name = c.column_name
           AND tc.constraint_type = 'FOREIGN KEY'
         LIMIT 1) as fk_ref,
        -- Check if unique
        CASE WHEN EXISTS (
          SELECT 1 FROM information_schema.table_constraints tc
          JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name
          WHERE tc.table_name = table_rec.table_name
            AND kcu.column_name = c.column_name
            AND tc.constraint_type = 'UNIQUE'
        ) THEN 'UNIQUE' ELSE '' END as is_unique
      FROM information_schema.columns c
      WHERE c.table_name = table_rec.table_name
        AND c.table_schema = 'public'
      ORDER BY c.ordinal_position
    LOOP
      RAISE NOTICE '  % | % | % | % | % | % | %',
        RPAD(column_rec.column_name, 25),
        RPAD(CASE 
          WHEN column_rec.character_maximum_length IS NOT NULL 
          THEN column_rec.data_type || '(' || column_rec.character_maximum_length || ')'
          WHEN column_rec.numeric_precision IS NOT NULL 
          THEN column_rec.data_type || '(' || column_rec.numeric_precision || ')'
          ELSE column_rec.data_type
        END, 20),
        CASE WHEN column_rec.is_nullable = 'NO' THEN 'NOT NULL' ELSE 'NULL' END,
        COALESCE(column_rec.is_pk, ''),
        COALESCE(column_rec.fk_ref, ''),
        COALESCE(column_rec.is_unique, ''),
        COALESCE('DEFAULT ' || column_rec.column_default, '');
    END LOOP;
    
    RAISE NOTICE '';
    
    -- Check for constraints
    SELECT COUNT(*) > 0 INTO has_constraints
    FROM information_schema.table_constraints tc
    WHERE tc.table_name = table_rec.table_name
      AND tc.table_schema = 'public'
      AND tc.constraint_type = 'CHECK';
    
    IF has_constraints THEN
      RAISE NOTICE 'CHECK Constraints:';
      RAISE NOTICE '----------------------------------------------------------------------------';
      
      FOR constraint_rec IN
        SELECT 
          tc.constraint_name,
          cc.check_clause
        FROM information_schema.table_constraints tc
        JOIN information_schema.check_constraints cc
          ON tc.constraint_name = cc.constraint_name
        WHERE tc.table_name = table_rec.table_name
          AND tc.table_schema = 'public'
          AND tc.constraint_type = 'CHECK'
      LOOP
        RAISE NOTICE '  %: %', constraint_rec.constraint_name, constraint_rec.check_clause;
      END LOOP;
      
      RAISE NOTICE '';
    END IF;
    
    -- Check for indexes
    SELECT COUNT(*) > 0 INTO has_indexes
    FROM pg_indexes
    WHERE tablename = table_rec.table_name
      AND schemaname = 'public';
    
    IF has_indexes THEN
      RAISE NOTICE 'Indexes:';
      RAISE NOTICE '----------------------------------------------------------------------------';
      
      FOR index_rec IN
        SELECT 
          indexname,
          indexdef
        FROM pg_indexes
        WHERE tablename = table_rec.table_name
          AND schemaname = 'public'
        ORDER BY indexname
      LOOP
        RAISE NOTICE '  %', index_rec.indexname;
        RAISE NOTICE '    %', index_rec.indexdef;
      END LOOP;
      
      RAISE NOTICE '';
    END IF;
    
    RAISE NOTICE '';
  END LOOP;
  
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'END OF SCHEMA DOCUMENTATION';
  RAISE NOTICE '============================================================================';
END $$;

-- ============================================================================
-- OPTION 4: GENERATE CREATE TABLE STATEMENTS
-- ============================================================================
-- Use this to recreate the schema elsewhere

DO $$
DECLARE
  table_rec RECORD;
  column_rec RECORD;
  constraint_rec RECORD;
  create_stmt TEXT;
  columns_list TEXT;
  constraints_list TEXT;
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'CREATE TABLE STATEMENTS';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '';
  
  FOR table_rec IN 
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  LOOP
    columns_list := '';
    constraints_list := '';
    
    -- Build columns list
    FOR column_rec IN
      SELECT 
        c.column_name,
        c.data_type,
        c.character_maximum_length,
        c.numeric_precision,
        c.numeric_scale,
        c.is_nullable,
        c.column_default,
        c.udt_name
      FROM information_schema.columns c
      WHERE c.table_name = table_rec.table_name
        AND c.table_schema = 'public'
      ORDER BY c.ordinal_position
    LOOP
      IF columns_list != '' THEN
        columns_list := columns_list || ',
  ';
      END IF;
      
      columns_list := columns_list || column_rec.column_name || ' ';
      
      -- Add type
      IF column_rec.character_maximum_length IS NOT NULL THEN
        columns_list := columns_list || column_rec.data_type || '(' || column_rec.character_maximum_length || ')';
      ELSIF column_rec.numeric_precision IS NOT NULL THEN
        columns_list := columns_list || column_rec.data_type || '(' || column_rec.numeric_precision || ',' || COALESCE(column_rec.numeric_scale, 0) || ')';
      ELSE
        columns_list := columns_list || column_rec.udt_name;
      END IF;
      
      -- Add NOT NULL
      IF column_rec.is_nullable = 'NO' THEN
        columns_list := columns_list || ' NOT NULL';
      END IF;
      
      -- Add DEFAULT
      IF column_rec.column_default IS NOT NULL THEN
        columns_list := columns_list || ' DEFAULT ' || column_rec.column_default;
      END IF;
    END LOOP;
    
    -- Build constraints
    FOR constraint_rec IN
      SELECT 
        tc.constraint_type,
        tc.constraint_name,
        STRING_AGG(kcu.column_name, ', ' ORDER BY kcu.ordinal_position) as columns,
        ccu.table_name as ref_table,
        ccu.column_name as ref_column
      FROM information_schema.table_constraints tc
      LEFT JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      LEFT JOIN information_schema.constraint_column_usage ccu
        ON tc.constraint_name = ccu.constraint_name
        AND tc.table_schema = ccu.table_schema
      WHERE tc.table_name = table_rec.table_name
        AND tc.table_schema = 'public'
        AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
      GROUP BY tc.constraint_type, tc.constraint_name, ccu.table_name, ccu.column_name
    LOOP
      constraints_list := constraints_list || ',
  ';
      
      IF constraint_rec.constraint_type = 'PRIMARY KEY' THEN
        constraints_list := constraints_list || 'PRIMARY KEY (' || constraint_rec.columns || ')';
      ELSIF constraint_rec.constraint_type = 'FOREIGN KEY' THEN
        constraints_list := constraints_list || 'FOREIGN KEY (' || constraint_rec.columns || ') REFERENCES ' || 
          constraint_rec.ref_table || '(' || constraint_rec.ref_column || ')';
      ELSIF constraint_rec.constraint_type = 'UNIQUE' THEN
        constraints_list := constraints_list || 'UNIQUE (' || constraint_rec.columns || ')';
      END IF;
    END LOOP;
    
    -- Generate CREATE TABLE statement
    create_stmt := 'CREATE TABLE ' || table_rec.table_name || ' (
  ' || columns_list || constraints_list || '
);';
    
    RAISE NOTICE '%', create_stmt;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- ============================================================================
-- OPTION 5: JSON OUTPUT (FOR PROGRAMMATIC USE)
-- ============================================================================
-- Use this to export schema as JSON for documentation tools

SELECT json_agg(
  json_build_object(
    'table_name', t.table_name,
    'columns', (
      SELECT json_agg(
        json_build_object(
          'column_name', c.column_name,
          'ordinal_position', c.ordinal_position,
          'data_type', c.data_type,
          'is_nullable', c.is_nullable,
          'column_default', c.column_default,
          'character_maximum_length', c.character_maximum_length,
          'is_primary_key', EXISTS (
            SELECT 1 FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
            WHERE tc.table_name = t.table_name
              AND kcu.column_name = c.column_name
              AND tc.constraint_type = 'PRIMARY KEY'
          ),
          'foreign_key_reference', (
            SELECT json_build_object(
              'referenced_table', ccu.table_name,
              'referenced_column', ccu.column_name
            )
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
            JOIN information_schema.constraint_column_usage ccu
              ON ccu.constraint_name = tc.constraint_name
            WHERE tc.table_name = t.table_name
              AND kcu.column_name = c.column_name
              AND tc.constraint_type = 'FOREIGN KEY'
            LIMIT 1
          )
        ) ORDER BY c.ordinal_position
      )
      FROM information_schema.columns c
      WHERE c.table_name = t.table_name
        AND c.table_schema = 'public'
    ),
    'constraints', (
      SELECT json_agg(
        json_build_object(
          'constraint_name', tc.constraint_name,
          'constraint_type', tc.constraint_type,
          'check_clause', cc.check_clause
        )
      )
      FROM information_schema.table_constraints tc
      LEFT JOIN information_schema.check_constraints cc
        ON tc.constraint_name = cc.constraint_name
      WHERE tc.table_name = t.table_name
        AND tc.table_schema = 'public'
    ),
    'indexes', (
      SELECT json_agg(
        json_build_object(
          'index_name', indexname,
          'index_definition', indexdef
        )
      )
      FROM pg_indexes
      WHERE tablename = t.table_name
        AND schemaname = 'public'
    )
  )
) as complete_schema
FROM information_schema.tables t
WHERE t.table_schema = 'public'
  AND t.table_type = 'BASE TABLE';

-- ============================================================================
-- OPTION 6: TABLE RELATIONSHIPS (ERD-STYLE)
-- ============================================================================
-- Use this to understand relationships between tables

SELECT 
  tc.table_name as source_table,
  kcu.column_name as source_column,
  ccu.table_name as referenced_table,
  ccu.column_name as referenced_column,
  tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.table_name, kcu.column_name;

-- ============================================================================
-- OPTION 7: TABLE SIZE AND ROW COUNT ANALYSIS
-- ============================================================================
-- Use this to understand database size and usage

SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - 
                 pg_relation_size(schemaname||'.'||tablename)) AS indexes_size,
  (SELECT COUNT(*) FROM (SELECT 1 FROM ONLY public.tablename LIMIT 1) AS t) as has_rows,
  n_live_tup AS row_count_estimate
FROM pg_tables
LEFT JOIN pg_stat_user_tables 
  ON pg_tables.tablename = pg_stat_user_tables.relname
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- ============================================================================
-- QUICK REFERENCE GUIDE
-- ============================================================================
/*
USAGE INSTRUCTIONS:

1. OPTION 1 - Simple List:
   - Quick overview of all columns
   - Best for: Initial exploration
   - Output: Tabular data

2. OPTION 2 - Detailed Schema:
   - Includes constraints and relationships
   - Best for: Comprehensive analysis
   - Output: Tabular data with constraint info

3. OPTION 3 - Formatted Text:
   - Human-readable documentation
   - Best for: Reading in SQL console
   - Output: NOTICE messages (check Messages tab)

4. OPTION 4 - CREATE Statements:
   - Reverse-engineered DDL
   - Best for: Recreating schema elsewhere
   - Output: NOTICE messages with SQL

5. OPTION 5 - JSON Output:
   - Machine-readable format
   - Best for: Documentation tools, APIs
   - Output: JSON object

6. OPTION 6 - Relationships:
   - Foreign key mappings
   - Best for: Understanding table relationships
   - Output: Tabular data

7. OPTION 7 - Size Analysis:
   - Storage usage and row counts
   - Best for: Database optimization
   - Output: Tabular data with sizes

TIPS:
- Run OPTION 3 and check the "Messages" tab in Supabase for formatted output
- Use OPTION 5 for automated documentation generation
- Combine OPTION 2 with OPTION 6 for comprehensive schema understanding
*/

