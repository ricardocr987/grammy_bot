import { redisService } from '.';
import { RateLimitResult } from '../telegram';

const RATE_LIMIT_WINDOW = 60; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 50;

export const rateLimiter = {
  async checkRateLimit(userId: number): Promise<RateLimitResult> {
    const key = `rate_limit:${userId}`;
    const now = Date.now();
    const windowStart = now - (RATE_LIMIT_WINDOW * 1000);

    try {
      // Get current request count
      const currentCount = await redisService.get(key);
      const count = currentCount ? parseInt(currentCount) : 0;

      if (count >= RATE_LIMIT_MAX_REQUESTS) {
        // Check if window has expired
        const ttl = await redisService.get(`${key}:ttl`);
        const resetTime = ttl ? parseInt(ttl) : now + (RATE_LIMIT_WINDOW * 1000);
        const retryAfter = Math.ceil((resetTime - now) / 1000);

        return {
          allowed: false,
          remaining: 0,
          retryAfter,
          resetTime
        };
      }

      // Increment counter
      const newCount = count + 1;
      await redisService.set(key, newCount.toString(), RATE_LIMIT_WINDOW);
      await redisService.set(`${key}:ttl`, (now + (RATE_LIMIT_WINDOW * 1000)).toString(), RATE_LIMIT_WINDOW);

      return {
        allowed: true,
        remaining: RATE_LIMIT_MAX_REQUESTS - newCount,
        retryAfter: 0,
        resetTime: now + (RATE_LIMIT_WINDOW * 1000)
      };
    } catch (error) {
      console.error('Rate limiter error:', error);
      // Allow request if Redis is down
      return {
        allowed: true,
        remaining: RATE_LIMIT_MAX_REQUESTS,
        retryAfter: 0,
        resetTime: now + (RATE_LIMIT_WINDOW * 1000)
      };
    }
  },

  async getRateLimitInfo(userId: number): Promise<RateLimitResult> {
    const key = `rate_limit:${userId}`;
    const now = Date.now();

    try {
      const currentCount = await redisService.get(key);
      const count = currentCount ? parseInt(currentCount) : 0;
      const ttl = await redisService.get(`${key}:ttl`);
      const resetTime = ttl ? parseInt(ttl) : now + (RATE_LIMIT_WINDOW * 1000);

      return {
        allowed: count < RATE_LIMIT_MAX_REQUESTS,
        remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - count),
        retryAfter: Math.ceil((resetTime - now) / 1000),
        resetTime
      };
    } catch (error) {
      console.error('Rate limiter info error:', error);
      return {
        allowed: true,
        remaining: RATE_LIMIT_MAX_REQUESTS,
        retryAfter: 0,
        resetTime: now + (RATE_LIMIT_WINDOW * 1000)
      };
    }
  }
};
