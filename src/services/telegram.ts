// Telegram service types and interfaces

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfter: number
  resetTime: number
}

export interface TelegramUser {
  id: number
  is_bot: boolean
  first_name: string
  last_name?: string
  username?: string
  language_code?: string
}

export interface TelegramChat {
  id: number
  type: 'private' | 'group' | 'supergroup' | 'channel'
  title?: string
  username?: string
  first_name?: string
  last_name?: string
}

export interface TelegramMessage {
  message_id: number
  from?: TelegramUser
  chat: TelegramChat
  date: number
  text?: string
  reply_to_message?: TelegramMessage
}

export interface TelegramCallbackQuery {
  id: string
  from: TelegramUser
  message?: TelegramMessage
  data?: string
  chat_instance: string
}

export interface TelegramInlineKeyboardButton {
  text: string
  url?: string
  callback_data?: string
  web_app?: {
    url: string
  }
}

export interface TelegramInlineKeyboardMarkup {
  inline_keyboard: TelegramInlineKeyboardButton[][]
}

export interface TelegramReplyKeyboardMarkup {
  keyboard: TelegramInlineKeyboardButton[][]
  resize_keyboard?: boolean
  one_time_keyboard?: boolean
  selective?: boolean
}

export interface TelegramReplyKeyboardRemove {
  remove_keyboard: true
  selective?: boolean
}

export type TelegramReplyMarkup = 
  | TelegramInlineKeyboardMarkup 
  | TelegramReplyKeyboardMarkup 
  | TelegramReplyKeyboardRemove

export interface SendMessageParams {
  chat_id: number | string
  text: string
  parse_mode?: 'HTML' | 'Markdown' | 'MarkdownV2'
  reply_markup?: TelegramReplyMarkup
  reply_to_message_id?: number
  disable_web_page_preview?: boolean
  disable_notification?: boolean
}

export interface EditMessageTextParams {
  chat_id?: number | string
  message_id?: number
  inline_message_id?: string
  text: string
  parse_mode?: 'HTML' | 'Markdown' | 'MarkdownV2'
  reply_markup?: TelegramReplyMarkup
  disable_web_page_preview?: boolean
}

export interface AnswerCallbackQueryParams {
  callback_query_id: string
  text?: string
  show_alert?: boolean
  url?: string
  cache_time?: number
}

export interface TelegramApiResponse<T = any> {
  ok: boolean
  result?: T
  error_code?: number
  description?: string
}
