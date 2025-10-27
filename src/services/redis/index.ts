import Redis from 'ioredis';
import { config } from '../../config';

let redis: Redis | null = null;

export const redisService = {
  async connect(): Promise<void> {
    if (redis) return;
    
    const maxRetries = 5;
    const retryDelay = 2000; // 2 seconds
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Redis connection attempt ${attempt}/${maxRetries}...`);
        
        redis = new Redis(config.REDIS_URL, {
          enableReadyCheck: false,
          maxRetriesPerRequest: 3,
          lazyConnect: true,
          connectTimeout: 10000,
          commandTimeout: 5000,
        });

        redis.on('error', (err) => {
          console.error('Redis connection error:', err);
          // Don't throw here, let the ping() handle the error
        });

        redis.on('connect', () => {
          console.log('✅ Redis connected');
        });

        redis.on('ready', () => {
          console.log('✅ Redis ready');
        });

        redis.on('close', () => {
          console.log('⚠️ Redis connection closed');
        });

        redis.on('reconnecting', () => {
          console.log('🔄 Redis reconnecting...');
        });

        // Test the connection
        await redis.ping();
        console.log('✅ Redis connection successful');
        return;
        
      } catch (error) {
        console.error(`❌ Redis connection attempt ${attempt} failed:`, error);
        
        if (redis) {
          try {
            await redis.quit();
          } catch (quitError) {
            // Ignore quit errors
          }
          redis = null;
        }
        
        if (attempt === maxRetries) {
          console.error('❌ All Redis connection attempts failed');
          throw new Error(`Failed to connect to Redis after ${maxRetries} attempts: ${error}`);
        }
        
        console.log(`⏳ Waiting ${retryDelay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }
  },

  async disconnect(): Promise<void> {
    if (redis) {
      await redis.quit();
      redis = null;
    }
  },

  isReady(): boolean {
    return redis?.status === 'ready';
  },

  async healthCheck(): Promise<boolean> {
    if (!redis) return false;
    try {
      await redis.ping();
      return true;
    } catch (error) {
      console.error('Redis health check failed:', error);
      return false;
    }
  },

  getClient(): Redis | null {
    return redis;
  },

  async get(key: string): Promise<string | null> {
    if (!redis) {
      console.warn('Redis not connected, attempting to reconnect...');
      try {
        await this.connect();
      } catch (error) {
        console.error('Failed to reconnect to Redis:', error);
        throw new Error('Redis not connected and reconnection failed');
      }
    }
    
    try {
      return await redis!.get(key);
    } catch (error) {
      console.error('Redis get operation failed:', error);
      throw error;
    }
  },

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (!redis) {
      console.warn('Redis not connected, attempting to reconnect...');
      try {
        await this.connect();
      } catch (error) {
        console.error('Failed to reconnect to Redis:', error);
        throw new Error('Redis not connected and reconnection failed');
      }
    }
    
    try {
      if (ttlSeconds) {
        await redis!.setex(key, ttlSeconds, value);
      } else {
        await redis!.set(key, value);
      }
    } catch (error) {
      console.error('Redis set operation failed:', error);
      throw error;
    }
  },

  async del(key: string): Promise<void> {
    if (!redis) {
      console.warn('Redis not connected, attempting to reconnect...');
      try {
        await this.connect();
      } catch (error) {
        console.error('Failed to reconnect to Redis:', error);
        throw new Error('Redis not connected and reconnection failed');
      }
    }
    
    try {
      await redis!.del(key);
    } catch (error) {
      console.error('Redis del operation failed:', error);
      throw error;
    }
  },

  async exists(key: string): Promise<boolean> {
    if (!redis) {
      console.warn('Redis not connected, attempting to reconnect...');
      try {
        await this.connect();
      } catch (error) {
        console.error('Failed to reconnect to Redis:', error);
        throw new Error('Redis not connected and reconnection failed');
      }
    }
    
    try {
      const result = await redis!.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Redis exists operation failed:', error);
      throw error;
    }
  },

  async getJson<T>(key: string): Promise<T | null> {
    try {
      const value = await this.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Error parsing JSON from Redis:', error);
      return null;
    }
  },

  async setJson(key: string, value: any, ttlSeconds?: number): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await this.set(key, jsonValue, ttlSeconds);
    } catch (error) {
      console.error('Error serializing JSON for Redis:', error);
      throw error;
    }
  }
};
