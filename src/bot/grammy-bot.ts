import { Bot, session, Composer } from 'grammy'
import { RedisAdapter } from '@grammyjs/storage-redis'
import { config } from '../config'
import { database } from '../database'
import { BotContext, SessionData } from '../types/grammy-context'
import { redisService } from '../services/redis'

// Import middleware
import { loggingMiddleware } from '../middleware/logging'
import { rateLimitMiddleware } from '../middleware/rateLimit'
import { walletMiddleware } from '../middleware/wallet'
import { referralMiddleware } from '../middleware/referral'
import { createGrammyErrorHandler } from '../middleware/errorHandler'

// Import commands
import { setupCommands } from '../commands'

// Import menu handlers
import { setupMenuHandlers } from '../menus'

export class GrammyBot {
  private bot: Bot<BotContext>
  private composer: Composer<BotContext>
  private redisAdapter: RedisAdapter<SessionData> | null = null
  private isStarted: boolean = false

  constructor() {
    this.bot = new Bot<BotContext>(config.BOT_TELEGRAM_KEY, {
      client: {
        timeoutSeconds: 90,
      },
    })

    this.composer = new Composer<BotContext>()
    this.setupBot()
  }

  private initializeRedisAdapter(): void {
    if (!this.redisAdapter) {
      this.redisAdapter = new RedisAdapter({
        instance: redisService.getClient()!,
        ttl: 24 * 60 * 60, // 24 hours in seconds
        autoParseDates: true
      })
    }
  }

  private setupBot(): void {
    // Add database to context
    this.bot.use((ctx, next) => {
      ctx.db = database
      return next()
    })

    // Apply core middleware
    this.bot.use(loggingMiddleware)
    this.bot.use(session({
      initial: (): SessionData => ({
        lastActivity: new Date(),
        menuHistory: []
      }),
      getSessionKey: (ctx) => {
        if (!ctx.from?.id) return undefined
        return `session:${ctx.from.id}`
      },
      storage: this.redisAdapter!
    }))
    this.bot.use(rateLimitMiddleware)
    this.bot.use(walletMiddleware)
    this.bot.use(referralMiddleware)

    // Setup commands
    setupCommands(this.bot)

    // Setup menu handlers
    setupMenuHandlers(this.bot)

    // Setup error handling
    this.bot.catch((err) => {
      console.error('Bot error:', err)
    })
  }

  async start(): Promise<void> {
    if (this.isStarted) {
      console.log('⚠️ GrammyBot already started, skipping...')
      return
    }
    
    try {
      // Ensure Redis is connected before starting bot
      await redisService.connect()
      
      // Initialize Redis adapter after Redis is connected
      this.initializeRedisAdapter()
      
      await this.bot.start()
      this.isStarted = true
      console.log('✅ GrammyBot started successfully')
    } catch (error) {
      console.error('❌ Failed to start GrammyBot:', error)
      throw error
    }
  }

  async stop(): Promise<void> {
    if (!this.isStarted) {
      console.log('⚠️ GrammyBot not started, skipping stop...')
      return
    }
    
    try {
      await this.bot.stop()
      this.isStarted = false
      console.log('✅ GrammyBot stopped successfully')
    } catch (error) {
      console.error('❌ Error stopping GrammyBot:', error)
    }
  }

  getBot(): Bot<BotContext> {
    return this.bot
  }

  getComposer(): Composer<BotContext> {
    return this.composer
  }
}

// Create singleton instance
export const grammyBot = new GrammyBot()
