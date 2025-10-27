#!/usr/bin/env bun

import postgres from 'postgres'
import { config } from '../../config'
import { readFileSync, readdirSync } from 'fs'
import { join, extname } from 'path'

async function resetDatabase() {
  console.log('🔄 Resetting database...')
  
  const sql = postgres(config.DATABASE_URL)
  
  try {
    // Drop all tables in the correct order (respecting foreign key constraints)
    console.log('🗑️  Dropping existing tables...')
    
    await sql`DROP TABLE IF EXISTS referral_stats CASCADE;`
    await sql`DROP TABLE IF EXISTS lending_events CASCADE;`
    await sql`DROP TABLE IF EXISTS limit_order_events CASCADE;`
    await sql`DROP TABLE IF EXISTS dca_events CASCADE;`
    await sql`DROP TABLE IF EXISTS swap_events CASCADE;`
    await sql`DROP TABLE IF EXISTS token_metadata CASCADE;`
    await sql`DROP TABLE IF EXISTS users CASCADE;`
    
    // Drop enums
    console.log('🗑️  Dropping existing enums...')
    
    await sql`DROP TYPE IF EXISTS swap_status CASCADE;`
    await sql`DROP TYPE IF EXISTS dca_status CASCADE;`
    await sql`DROP TYPE IF EXISTS dca_frequency CASCADE;`
    await sql`DROP TYPE IF EXISTS limit_order_status CASCADE;`
    await sql`DROP TYPE IF EXISTS limit_order_side CASCADE;`
    await sql`DROP TYPE IF EXISTS lending_action CASCADE;`
    await sql`DROP TYPE IF EXISTS lending_status CASCADE;`
    
    // Drop the update function
    await sql`DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;`
    
    console.log('✅ Database reset completed!')
    
  } catch (error) {
    console.error('❌ Error resetting database:', error)
    throw error
  } finally {
    await sql.end()
  }
}

async function runMigration() {
  console.log('🔄 Running database migration...')
  
  const sql = postgres(config.DATABASE_URL)
  
  try {
    // Get migrations directory path
    const migrationsDir = join(__dirname, '../migrations')
    
    // Read all files in migrations directory
    const allFiles = readdirSync(migrationsDir)
    
    // Filter for SQL files and sort them by name (which includes the number prefix)
    const migrationFiles = allFiles
      .filter(file => extname(file) === '.sql')
      .sort() // This will sort by filename, which includes the number prefix
    
    console.log(`📋 Found ${migrationFiles.length} migration files:`, migrationFiles)
    
    // Execute each migration file in order
    for (const migrationFile of migrationFiles) {
      console.log(`📝 Executing migration: ${migrationFile}`)
      const migrationPath = join(migrationsDir, migrationFile)
      const migrationSQL = readFileSync(migrationPath, 'utf8')
      
      // Execute the migration file
      await sql.unsafe(migrationSQL)
      console.log(`✅ Completed: ${migrationFile}`)
    }
    
    console.log('✅ Database migration completed successfully!')
    
  } catch (error) {
    console.error('❌ Error running migration:', error)
    throw error
  } finally {
    await sql.end()
  }
}

async function main() {
  const command = process.argv[2]
  
  try {
    if (command === 'reset') {
      await resetDatabase()
    } else if (command === 'migrate') {
      await runMigration()
    } else if (command === 'setup') {
      await resetDatabase()
      await runMigration()
    } else {
      console.log('Usage:')
      console.log('  bun run src/database/scripts/migrate.ts reset    - Reset database')
      console.log('  bun run src/database/scripts/migrate.ts migrate  - Run migration')
      console.log('  bun run src/database/scripts/migrate.ts setup    - Reset + migrate')
      process.exit(1)
    }
  } catch (error) {
    console.error('❌ Script failed:', error)
    process.exit(1)
  }
}

// Run the script
main().catch(console.error)
