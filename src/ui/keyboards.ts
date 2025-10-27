import { InlineKeyboard } from 'grammy'

export interface ButtonConfig {
  text: string
  callbackData: string
  url?: string
}

export class KeyboardBuilder {
  private keyboard: InlineKeyboard

  constructor() {
    this.keyboard = new InlineKeyboard()
  }

  addRow(buttons: ButtonConfig[]): KeyboardBuilder {
    for (const button of buttons) {
      if (button.url) {
        this.keyboard.url(button.text, button.url)
      } else {
        this.keyboard.text(button.text, button.callbackData)
      }
    }
    this.keyboard.row()
    return this
  }

  addButton(text: string, callbackData: string, url?: string): KeyboardBuilder {
    if (url) {
      this.keyboard.url(text, url)
    } else {
      this.keyboard.text(text, callbackData)
    }
    return this
  }

  addUrlButton(text: string, url: string): KeyboardBuilder {
    this.keyboard.url(text, url)
    return this
  }

  addCallbackButton(text: string, callbackData: string): KeyboardBuilder {
    this.keyboard.text(text, callbackData)
    return this
  }

  build(): InlineKeyboard {
    return this.keyboard
  }

  static create(): KeyboardBuilder {
    return new KeyboardBuilder()
  }
}

// Common keyboard patterns
export class CommonKeyboards {
  // Navigation keyboards
  static backCancel(): InlineKeyboard {
    return new InlineKeyboard()
      .text('⬅️ Back', 'nav:back')
      .text('❌ Cancel', 'nav:cancel')
  }

  static backMenu(): InlineKeyboard {
    return new InlineKeyboard()
      .text('⬅️ Back', 'nav:back')
      .text('🏠 Menu', 'nav:menu')
  }

  static menuOnly(): InlineKeyboard {
    return new InlineKeyboard()
      .text('🏠 Menu', 'nav:menu')
  }

  // Confirmation keyboards
  static confirmCancel(): InlineKeyboard {
    return new InlineKeyboard()
      .text('✅ Confirm', 'confirm:yes')
      .text('❌ Cancel', 'confirm:no')
  }

  static yesNo(): InlineKeyboard {
    return new InlineKeyboard()
      .text('✅ Yes', 'choice:yes')
      .text('❌ No', 'choice:no')
  }

  // Amount selection keyboards
  static amountPercentages(): InlineKeyboard {
    return new InlineKeyboard()
      .text('25%', 'amount:25')
      .text('50%', 'amount:50')
      .text('100%', 'amount:100').row()
      .text('💰 Custom Amount', 'amount:custom')
  }

  static amountWithCustom(): InlineKeyboard {
    return new InlineKeyboard()
      .text('25%', 'amount:25')
      .text('50%', 'amount:50')
      .text('75%', 'amount:75')
      .text('100%', 'amount:100').row()
      .text('💰 Custom Amount', 'amount:custom')
  }

  // Frequency selection keyboards
  static frequencySelection(): InlineKeyboard {
    return new InlineKeyboard()
      .text('📅 Daily', 'frequency:daily')
      .text('📆 Weekly', 'frequency:weekly').row()
      .text('🗓️ Monthly', 'frequency:monthly')
  }

  // Order side selection
  static orderSide(): InlineKeyboard {
    return new InlineKeyboard()
      .text('📈 Buy', 'side:buy')
      .text('📉 Sell', 'side:sell')
  }

  // Pagination keyboards
  static pagination(currentPage: number, totalPages: number, prefix: string): InlineKeyboard {
    const keyboard = new InlineKeyboard()
    
    if (currentPage > 1) {
      keyboard.text('⬅️', `${prefix}:page:${currentPage - 1}`)
    }
    
    keyboard.text(`${currentPage}/${totalPages}`, `${prefix}:page:info`)
    
    if (currentPage < totalPages) {
      keyboard.text('➡️', `${prefix}:page:${currentPage + 1}`)
    }
    
    return keyboard
  }

  // Token selection keyboards
  static tokenSelection(tokens: Array<{ symbol: string; mint: string; name: string }>): InlineKeyboard {
    const keyboard = new InlineKeyboard()
    
    // Add tokens in rows of 2
    for (let i = 0; i < tokens.length; i += 2) {
      keyboard.text(tokens[i].symbol, `token:${tokens[i].mint}`)
      
      if (i + 1 < tokens.length) {
        keyboard.text(tokens[i + 1].symbol, `token:${tokens[i + 1].mint}`)
      }
      
      if (i + 1 < tokens.length) {
        keyboard.row()
      }
    }
    
    return keyboard
  }

  // Search keyboards
  static searchActions(): InlineKeyboard {
    return new InlineKeyboard()
      .text('🔍 Search', 'search:start')
      .text('📋 Popular', 'search:popular')
  }

  // Status keyboards
  static statusActions(): InlineKeyboard {
    return new InlineKeyboard()
      .text('⏸️ Pause', 'status:pause')
      .text('▶️ Resume', 'status:resume').row()
      .text('❌ Delete', 'status:delete')
  }

  // Refresh keyboards
  static refresh(): InlineKeyboard {
    return new InlineKeyboard()
      .text('🔄 Refresh', 'refresh')
  }

  // Empty keyboard
  static empty(): InlineKeyboard {
    return new InlineKeyboard()
  }
}

// Utility functions
export function createTokenButton(symbol: string, mint: string): ButtonConfig {
  return {
    text: symbol,
    callbackData: `token:${mint}`
  }
}

export function createActionButton(text: string, action: string, params?: Record<string, string>): ButtonConfig {
  const callbackData = params 
    ? `${action}:${Object.entries(params).map(([k, v]) => `${k}=${v}`).join(':')}`
    : action
  
  return {
    text,
    callbackData
  }
}

export function createUrlButton(text: string, url: string): ButtonConfig {
  return {
    text,
    url,
    callbackData: ''
  }
}

