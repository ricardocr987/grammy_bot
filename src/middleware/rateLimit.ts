import { BotContext } from '../types/grammy-context'
import { redisService } from '../services/redis'

interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  keyGenerator?: (ctx: BotContext) => string
  skipSuccessfulRequests?: boolean
  skipFailedRequests?: boolean
}

const defaultConfig: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30, // 30 requests per minute
  keyGenerator: (ctx) => `rate_limit:${ctx.from?.id || 'unknown'}`,
  skipSuccessfulRequests: false,
  skipFailedRequests: false
}

export function createRateLimitMiddleware(config: Partial<RateLimitConfig> = {}) {
  const finalConfig = { ...defaultConfig, ...config }

  return async (ctx: BotContext, next: () => Promise<void>) => {
    if (!ctx.from?.id) {
      return next()
    }

    const key = finalConfig.keyGenerator!(ctx)
    const now = Date.now()
    const windowStart = now - finalConfig.windowMs

    try {
      // Get current requests in window
      const requests = await redisService.getJson<number[]>(key) || []
      
      // Filter out old requests outside the window
      const validRequests = requests.filter(timestamp => timestamp > windowStart)
      
      // Check if limit exceeded
      if (validRequests.length >= finalConfig.maxRequests) {
        const oldestRequest = Math.min(...validRequests)
        const resetTime = Math.ceil((oldestRequest + finalConfig.windowMs - now) / 1000)
        
        console.log(`Rate limit exceeded for user ${ctx.from.id}. Reset in ${resetTime}s`)
        
        await ctx.reply(
          `⏰ Rate limit exceeded! You can make ${finalConfig.maxRequests} requests per minute.\n\n` +
          `Please wait ${resetTime} seconds before trying again.`
        )
        return
      }

      // Add current request
      validRequests.push(now)
      
      // Store updated requests
      await redisService.setJson(key, validRequests, Math.ceil(finalConfig.windowMs / 1000))
      
      // Add rate limit info to context
      ctx.rateLimit = {
        limit: finalConfig.maxRequests,
        remaining: finalConfig.maxRequests - validRequests.length,
        resetTime: Math.ceil((validRequests[0] + finalConfig.windowMs - now) / 1000)
      }

      await next()
    } catch (error) {
      console.error('Rate limit middleware error:', error)
      // Continue on error to avoid blocking users
      await next()
    }
  }
}

export const rateLimitMiddleware = createRateLimitMiddleware()

// Stricter rate limit for sensitive operations
export const strictRateLimitMiddleware = createRateLimitMiddleware({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 requests per minute
})

// Very strict rate limit for wallet operations
export const walletRateLimitMiddleware = createRateLimitMiddleware({
  windowMs: 5 * 60 * 1000, // 5 minutes
  maxRequests: 5, // 5 requests per 5 minutes
})

