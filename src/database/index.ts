import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { config } from '../config'
import * as schema from './schema'

// Create postgres connection
const connectionString = config.DATABASE_URL
const client = postgres(connectionString, { max: 1 })

// Create database instance
export const database = drizzle(client, { schema })

// Export schema for use in other files
export * from './schema'

// Export repositories
export * from './repositories/users'
// Token repository removed - using Jupiter API + Redis
export * from './repositories/swaps'
export * from './repositories/dca'
export * from './repositories/limitOrders'
export * from './repositories/lending'

