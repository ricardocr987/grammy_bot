import { Hono } from 'hono'
import { config } from './config'
import { grammyBot } from './bot/grammy-bot'
import { redisService } from './services/redis'

const app = new Hono()

// Application state management
let isInitialized = false
let isShuttingDown = false

// Initialize bot and handlers on startup
async function initialize() {
  if (isInitialized || isShuttingDown) {
    console.log('⚠️ Application already initialized or shutting down, skipping...')
    return
  }
  
  try {
    isInitialized = true
    // Initialize Redis connection first
    console.log('🔄 Connecting to Redis...')
    await redisService.connect()
    console.log('✅ Redis connected successfully')
    
    // Launch grammY bot
    await grammyBot.start()
    console.log('✅ GrammyBot initialized and ready')
  } catch (error) {
    console.error('❌ Failed to initialize application:', error)
    isInitialized = false
    process.exit(1)
  }
}

// Initialize the application
initialize()

// Graceful shutdown handler
async function gracefulShutdown(signal: string) {
  if (isShuttingDown) {
    console.log('⚠️ Shutdown already in progress, forcing exit...')
    process.exit(1)
  }
  
  isShuttingDown = true
  console.log(`🔄 Shutting down... Received ${signal}`)
  
  try {
    if (isInitialized) {
      await grammyBot.stop()
      await redisService.disconnect()
    }
    console.log('✅ Shutdown completed')
  } catch (error) {
    console.log('⚠️ Shutdown error (ignoring):', error)
  }
  
  process.exit(0)
}

// Handle shutdown signals
process.once('SIGINT', () => gracefulShutdown('SIGINT'))
process.once('SIGTERM', () => gracefulShutdown('SIGTERM'))

// Health check endpoint
app.get('/', (c) => {
  return c.json({ 
    status: 'ok', 
    message: 'Signalor Bot API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  })
})

// Webhook endpoint for Telegram updates
app.post(`/bot${config.BOT_TELEGRAM_KEY}`, async (c) => {
  try {
    const update = await c.req.json()
    await grammyBot.getBot().handleUpdate(update)
    return c.text('OK', 200)
  } catch (error) {
    console.error('Error processing webhook:', error)
    return c.text('Internal Server Error', 500)
  }
})

// Webhook management endpoints
app.get('/webhook/info', async (c) => {
  try {
    const info = await grammyBot.getBot().api.getWebhookInfo()
    return c.json(info)
  } catch (error) {
    console.error('Error getting webhook info:', error)
    return c.text('Error getting webhook info', 500)
  }
})

app.post('/webhook/setup', async (c) => {
  try {
    const { webhookUrl, secretToken } = await c.req.json()
    await grammyBot.getBot().api.setWebhook(webhookUrl, { secret_token: secretToken })
    return c.json({ success: true, message: 'Webhook configured successfully' })
  } catch (error) {
    console.error('Error setting webhook:', error)
    return c.json({ success: false, error: 'Failed to set webhook' }, 500)
  }
})

app.delete('/webhook', async (c) => {
  try {
    await grammyBot.getBot().api.deleteWebhook()
    return c.json({ success: true, message: 'Webhook deleted successfully' })
  } catch (error) {
    console.error('Error deleting webhook:', error)
    return c.json({ success: false, error: 'Failed to delete webhook' }, 500)
  }
})

export default app
