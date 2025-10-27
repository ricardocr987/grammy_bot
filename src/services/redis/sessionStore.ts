import { SessionData } from '../../types/grammy-context'
import { redisService } from './index'

// Session store interface for Redis implementation
export interface SessionStore {
  get(key: string): Promise<SessionData | undefined>
  set(key: string, session: SessionData, ttl?: number): Promise<void>
  delete(key: string): Promise<void>
  clear(): Promise<void>
  exists(key: string): Promise<boolean>
  extend(key: string, ttl?: number): Promise<void>
  getKeys(pattern?: string): Promise<string[]>
  getSessionCount(): Promise<number>
}

export class RedisSessionStore implements SessionStore {
  private ttl: number

  constructor(ttl = 3600) {
    this.ttl = ttl
  }

  async get(key: string): Promise<SessionData | undefined> {
    try {
      const session = await redisService.getJson<SessionData>(key)
      if (!session) return undefined
      
      // Properly deserialize Date objects
      if (session.lastActivity && typeof session.lastActivity === 'string') {
        session.lastActivity = new Date(session.lastActivity)
      }
      
      return session
    } catch (error) {
      console.error('Error getting session from Redis:', error)
      return undefined
    }
  }

  async set(key: string, session: SessionData, ttl?: number): Promise<void> {
    try {
      const sessionTtl = ttl || this.ttl
      
      // Create a copy to avoid modifying the original session
      const sessionCopy = { ...session }
      
      // Properly serialize Date objects
      if (sessionCopy.lastActivity instanceof Date) {
        sessionCopy.lastActivity = sessionCopy.lastActivity.toISOString() as any
      }
      
      await redisService.setJson(key, sessionCopy, sessionTtl)
    } catch (error) {
      console.error('Error setting session in Redis:', error)
      throw error
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await redisService.del(key)
    } catch (error) {
      console.error('Error deleting session from Redis:', error)
      throw error
    }
  }

  async clear(): Promise<void> {
    try {
      // Clear all session keys (assuming they start with 'session:')
      const redisClient = redisService.getClient()
      if (!redisClient) {
        throw new Error('Redis client not available')
      }
      
      const keys = await redisClient.keys('session:*')
      if (keys.length > 0) {
        await redisClient.del(...keys)
      }
    } catch (error) {
      console.error('Error clearing sessions from Redis:', error)
      throw error
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const exists = await redisService.exists(key)
      return exists
    } catch (error) {
      console.error('Error checking session existence in Redis:', error)
      return false
    }
  }

  async extend(key: string, ttl?: number): Promise<void> {
    try {
      const sessionTtl = ttl || this.ttl
      const redisClient = redisService.getClient()
      if (!redisClient) {
        throw new Error('Redis client not available')
      }
      await redisClient.expire(key, sessionTtl)
    } catch (error) {
      console.error('Error extending session TTL in Redis:', error)
      throw error
    }
  }

  async getKeys(pattern = 'session:*'): Promise<string[]> {
    try {
      const redisClient = redisService.getClient()
      if (!redisClient) {
        throw new Error('Redis client not available')
      }
      return await redisClient.keys(pattern)
    } catch (error) {
      console.error('Error getting session keys from Redis:', error)
      return []
    }
  }

  async getSessionCount(): Promise<number> {
    try {
      const keys = await this.getKeys()
      return keys.length
    } catch (error) {
      console.error('Error getting session count from Redis:', error)
      return 0
    }
  }
}

export const redisSessionStore = new RedisSessionStore()

