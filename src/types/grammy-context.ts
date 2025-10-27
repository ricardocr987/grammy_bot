import { Context, SessionFlavor } from 'grammy'
import { database } from '../database'

// Session data interface for grammY
export interface SessionData {
  user?: {
    id: number
    username?: string
    firstName: string
    lastName?: string
  }
  wallet?: {
    address: string
    privyId: string
  }
  referralCode?: string
  lastActivity?: Date
  // Conversation state management
  currentConversation?: {
    type: 'swap' | 'limit-order' | 'dca' | 'lending' | 'withdraw'
    step: number
    messageId?: number // Store the message ID for editing
    data: {
      inputToken?: {
        symbol: string
        mint: string
        name: string
        decimals: number
      }
      outputToken?: {
        symbol: string
        mint: string
        name: string
        decimals: number
      }
      token?: {
        symbol: string
        mint: string
        name: string
        decimals: number
      }
      amount?: string
      price?: string
      triggerPrice?: string
      frequency?: '5min' | 'daily' | 'weekly' | 'monthly'
      side?: 'buy' | 'sell'
      totalCycles?: number
      recipientAddress?: string
      // Additional conversation-specific data
      customData?: Record<string, string | number | boolean>
    }
  }
  // Navigation state
  currentMenu?: string
  menuHistory?: string[]
}

// Extended context with custom properties
export interface BotContext extends Context, SessionFlavor<SessionData> {
  db: typeof database
  wallet?: {
    address: string
    privyId: string
  }
  user?: {
    id: number
    username?: string
    firstName: string
    lastName?: string
  }
  referralCode?: string
  rateLimit?: {
    limit: number
    remaining: number
    resetTime: number
  }
}

// Conversation step context
export type ConversationStepContext = BotContext

// Action handler context
export interface ActionContext extends BotContext {
  match: RegExpMatchArray
}

// Command context
export interface CommandContext extends BotContext {
  args: string[]
  messageId?: number
}

// Menu context for navigation
export interface MenuContext extends BotContext {
  currentMenu: string
  menuHistory: string[]
}
