import { BotContext } from '../types/grammy-context'
import { errorLoggingMiddleware } from './logging'

export async function errorHandlerMiddleware(error: any, ctx: BotContext, next: () => Promise<void>): Promise<void> {
  // Log the error
  await errorLoggingMiddleware(error, ctx)

  // Send user-friendly error message
  try {
    let errorMessage = '❌ An unexpected error occurred. Please try again later.'
    
    // Customize error message based on error type
    if (error.message?.includes('rate limit')) {
      errorMessage = '⏰ You\'re making requests too quickly. Please slow down and try again.'
    } else if (error.message?.includes('wallet')) {
      errorMessage = '💳 Wallet error. Please try /start to reinitialize your wallet.'
    } else if (error.message?.includes('network') || error.message?.includes('timeout')) {
      errorMessage = '🌐 Network error. Please check your connection and try again.'
    } else if (error.message?.includes('insufficient')) {
      errorMessage = '💰 Insufficient balance. Please check your wallet and try again.'
    } else if (error.message?.includes('invalid token')) {
      errorMessage = '🪙 Invalid token. Please check the token symbol and try again.'
    } else if (error.message?.includes('transaction failed')) {
      errorMessage = '❌ Transaction failed. Please try again or contact support if the issue persists.'
    }

    // Send error message
    await ctx.reply(errorMessage)
  } catch (replyError) {
    console.error('Failed to send error message to user:', replyError)
  }
}

// Create a grammY error handler
export function createGrammyErrorHandler() {
  return async (error: any, ctx: BotContext) => {
    await errorHandlerMiddleware(error, ctx, async () => {})
  }
}

export function createErrorHandler() {
  return errorHandlerMiddleware
}

