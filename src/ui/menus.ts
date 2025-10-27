import { InlineKeyboard } from 'grammy'

// Main menu
export class MainMenu {
  static create(): { text: string; reply_markup: InlineKeyboard } {
    return {
      text: '**🏠 Signalor Bot**\n\nWelcome to Signalor! Choose an option below:',
      reply_markup: new InlineKeyboard()
        .text('🔄 Trading', 'menu:trade')
        .text('💰 Earning', 'menu:earn').row()
        .text('📊 Information', 'menu:info')
        .text('⚙️ Account', 'menu:account')
    }
  }
}

// Trade menu
export class TradeMenu {
  static create(): { text: string; reply_markup: InlineKeyboard } {
    return {
      text: '**🔄 Trading**\n\nChoose your trading strategy:',
      reply_markup: new InlineKeyboard()
        .text('⚡ Quick Swap SOL→USDC', 'quick:swap:SOL:USDC')
        .text('⚡ Quick Swap USDC→SOL', 'quick:swap:USDC:SOL').row()
        .text('🔄 Custom Swap', 'trade:swap')
        .text('💰 DCA Strategy', 'trade:dca').row()
        .text('📊 Limit Order', 'trade:limit-order').row()
        .text('⬅️ Back', 'menu:main')
        .text('🏠 Menu', 'menu:main')
    }
  }
}

// Earn menu
export class EarnMenu {
  static create(): { text: string; reply_markup: InlineKeyboard } {
    return {
      text: '**💰 Earning**\n\nEarn passive income with your tokens:',
      reply_markup: new InlineKeyboard()
        .text('🏦 Start Lending', 'earn:lending:start')
        .text('📊 My Positions', 'earn:lending:positions').row()
        .text('👥 My Referrals', 'earn:referrals:stats')
        .text('🔗 Share Code', 'earn:referrals:share').row()
        .text('⬅️ Back', 'menu:main')
        .text('🏠 Menu', 'menu:main')
    }
  }
}

// Info menu
export class InfoMenu {
  static create(): { text: string; reply_markup: InlineKeyboard } {
    return {
      text: '**📊 Information**\n\nView your account information:',
      reply_markup: new InlineKeyboard()
        .text('💼 Holdings', 'info:holdings')
        .text('📊 Positions', 'info:positions').row()
        .text('📈 Transactions', 'info:transactions')
        .text('📋 History', 'info:history').row()
        .text('⬅️ Back', 'menu:main')
        .text('🏠 Menu', 'menu:main')
    }
  }
}

// Account menu
export class AccountMenu {
  static create(): { text: string; reply_markup: InlineKeyboard } {
    return {
      text: '**⚙️ Account**\n\nManage your account settings:',
      reply_markup: new InlineKeyboard()
        .text('💸 Withdraw', 'account:withdraw')
        .text('🔄 Refresh Balance', 'account:refresh').row()
        .text('🔔 Notifications', 'account:notifications')
        .text('🌐 Language', 'account:language').row()
        .text('❓ Help', 'account:help')
        .text('📞 Support', 'account:support').row()
        .text('⬅️ Back', 'menu:main')
        .text('🏠 Menu', 'menu:main')
    }
  }
}

// Common keyboard patterns
export class CommonKeyboards {
  static backCancel(): InlineKeyboard {
    return new InlineKeyboard()
      .text('⬅️ Back', 'nav:back')
      .text('❌ Cancel', 'nav:cancel')
  }

  static backMenu(): InlineKeyboard {
    return new InlineKeyboard()
      .text('⬅️ Back', 'nav:back')
      .text('🏠 Menu', 'menu:main')
  }

  static confirmCancel(): InlineKeyboard {
    return new InlineKeyboard()
      .text('✅ Confirm', 'confirm:yes')
      .text('❌ Cancel', 'confirm:no')
  }

  static amountPercentages(): InlineKeyboard {
    return new InlineKeyboard()
      .text('25%', 'amount:25')
      .text('50%', 'amount:50')
      .text('100%', 'amount:100').row()
      .text('💰 Custom Amount', 'amount:custom')
  }

  static frequencySelection(): InlineKeyboard {
    return new InlineKeyboard()
      .text('📅 Daily', 'frequency:daily')
      .text('📆 Weekly', 'frequency:weekly').row()
      .text('🗓️ Monthly', 'frequency:monthly')
  }

  static orderSide(): InlineKeyboard {
    return new InlineKeyboard()
      .text('📈 Buy', 'side:buy')
      .text('📉 Sell', 'side:sell')
  }

  static refresh(): InlineKeyboard {
    return new InlineKeyboard()
      .text('🔄 Refresh', 'refresh')
  }

  static empty(): InlineKeyboard {
    return new InlineKeyboard()
  }
}

// Utility functions
export function createMenu(title: string, description: string, keyboard: InlineKeyboard) {
  return {
    text: `**${title}**\n\n${description}`,
    reply_markup: keyboard
  }
}