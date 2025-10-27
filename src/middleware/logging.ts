import { BotContext } from '../types/grammy-context'

export async function loggingMiddleware(ctx: BotContext, next: () => Promise<void>) {
  const start = Date.now()
  const userId = ctx.from?.id || 'unknown'
  const updateId = ctx.update.update_id

  // Determine update type
  let updateType = 'unknown'
  if (ctx.message) updateType = 'message'
  else if (ctx.callbackQuery) updateType = 'callback_query'
  else if (ctx.inlineQuery) updateType = 'inline_query'
  else if (ctx.chosenInlineResult) updateType = 'chosen_inline_result'
  else if (ctx.channelPost) updateType = 'channel_post'
  else if (ctx.editedMessage) updateType = 'edited_message'
  else if (ctx.editedChannelPost) updateType = 'edited_channel_post'

  // Log incoming update
  console.log(`📨 [${updateType}] Update ${updateId} from user ${userId}`)

  // Log message details if it's a text message
  if (ctx.message && 'text' in ctx.message) {
    const text = ctx.message.text
    if (text) {
      const isCommand = text.startsWith('/')
      const logText = isCommand ? text : `${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`
      console.log(`💬 Message: ${logText}`)
    }
  }

  // Log callback query details
  if (ctx.callbackQuery && 'data' in ctx.callbackQuery) {
    console.log(`🔘 Callback: ${ctx.callbackQuery.data}`)
  }

  try {
    await next()
    
    const duration = Date.now() - start
    console.log(`✅ [${updateType}] Update ${updateId} processed in ${duration}ms`)
  } catch (error) {
    const duration = Date.now() - start
    console.error(`❌ [${updateType}] Update ${updateId} failed after ${duration}ms:`, error)
    throw error
  }
}

export async function errorLoggingMiddleware(error: any, ctx: BotContext): Promise<void> {
  const userId = ctx.from?.id || 'unknown'
  const updateId = ctx.update.update_id

  // Determine update type
  let updateType = 'unknown'
  if (ctx.message) updateType = 'message'
  else if (ctx.callbackQuery) updateType = 'callback_query'
  else if (ctx.inlineQuery) updateType = 'inline_query'
  else if (ctx.chosenInlineResult) updateType = 'chosen_inline_result'
  else if (ctx.channelPost) updateType = 'channel_post'
  else if (ctx.editedMessage) updateType = 'edited_message'
  else if (ctx.editedChannelPost) updateType = 'edited_channel_post'

  console.error(`💥 Error in ${updateType} update ${updateId} for user ${userId}:`, {
    error: error.message,
    stack: error.stack,
    update: {
      type: updateType,
      id: updateId,
      userId
    }
  })

  // Log additional context if available
  if (ctx.message && 'text' in ctx.message) {
    console.error(`Message text: ${ctx.message.text}`)
  }
  
  if (ctx.callbackQuery && 'data' in ctx.callbackQuery) {
    console.error(`Callback data: ${ctx.callbackQuery.data}`)
  }
}

