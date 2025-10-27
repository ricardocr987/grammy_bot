import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder } from '../ui/formatters'
import { setupInfoHandlers } from '../handlers/info-handlers'
import { setupSwapHandlers, handleSwapTextInput } from '../handlers/swap-handlers'
import { setupWithdrawHandlers, handleWithdrawTextInput } from '../handlers/withdraw-handlers'
import { setupDcaHandlers, handleDcaTextInput } from '../handlers/dca-handlers'
import { setupLimitOrderHandlers, handleLimitOrderTextInput } from '../handlers/limit-order-handlers'

export function setupMenuHandlers(bot: Bot<BotContext>): void {
  // Setup handlers
  setupInfoHandlers(bot)
  setupSwapHandlers(bot)
  setupWithdrawHandlers(bot)
  setupDcaHandlers(bot)
  setupLimitOrderHandlers(bot)
  
  // Main menu command
  bot.command('start', async (ctx) => {
    await showMainMenu(ctx)
  })

  bot.command('menu', async (ctx) => {
    await showMainMenu(ctx)
  })

  // Main menu callback
  bot.callbackQuery('menu:main', async (ctx) => {
    await showMainMenu(ctx)
  })

  // Trade menu
  bot.callbackQuery('menu:trade', async (ctx) => {
    await showTradeMenu(ctx)
  })

  // Earn menu
  bot.callbackQuery('menu:earn', async (ctx) => {
    await showEarnMenu(ctx)
  })

  // Info menu
  bot.callbackQuery('menu:info', async (ctx) => {
    await showInfoMenu(ctx)
  })

  // Account menu
  bot.callbackQuery('menu:account', async (ctx) => {
    await showAccountMenu(ctx)
  })

  // Back navigation
  bot.callbackQuery('nav:back', async (ctx) => {
    await handleBackNavigation(ctx)
  })

  // Cancel navigation
  bot.callbackQuery('nav:cancel', async (ctx) => {
    await ctx.answerCallbackQuery('Operation cancelled')
    await showMainMenu(ctx)
  })

  // Consolidated text message handler
  bot.on('message:text', async (ctx) => {
    const conversation = ctx.session.currentConversation
    if (!conversation) return

    console.log('📨 Consolidated text handler - message:', ctx.message?.text, 'conversation type:', conversation.type)

    try {
      switch (conversation.type) {
        case 'swap':
          await handleSwapTextInput(ctx)
          break
        case 'dca':
          await handleDcaTextInput(ctx)
          break
        case 'limit-order':
          await handleLimitOrderTextInput(ctx)
          break
        case 'withdraw':
          await handleWithdrawTextInput(ctx)
          break
        default:
          console.log('❌ Unknown conversation type:', conversation.type)
      }
    } catch (error) {
      console.error('❌ Error in consolidated text handler:', error)
    }
  })
}

async function showMainMenu(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('🏠 Signalor Bot')
    .addDescription('Welcome to Signalor! Choose an option below:')
    .addLine('**Trading** - Execute swaps, DCA, and limit orders')
    .addLine('**Earning** - Lend tokens and earn from referrals')
    .addLine('**Information** - View holdings, positions, and transactions')
    .addLine('**Account** - Manage wallet and settings')
    .build()

  const keyboard = new InlineKeyboard()
    .text('🔄 Trading', 'menu:trade').row()
    .text('💰 Earning', 'menu:earn').text('📊 Information', 'menu:info').row()
    .text('⚙️ Account', 'menu:account')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showTradeMenu(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('🔄 Trading')
    .addDescription('Choose your trading strategy:')
    .addLine('**Quick Actions** - Fast SOL/USDC swaps')
    .addLine('**Advanced Trading** - Custom swaps, DCA, and limit orders')
    .addLine('**Withdrawals** - Send tokens to other wallets')
    .build()

  const keyboard = new InlineKeyboard()
    .text('⚡ Quick Swap SOL→USDC', 'trade:quick:SOL:USDC')
    .text('⚡ Quick Swap USDC→SOL', 'trade:quick:USDC:SOL').row()
    .text('🔄 Custom Swap', 'trade:swap').text('💰 DCA Strategy', 'trade:dca').row()
    .text('📊 Limit Order', 'trade:limit-order').text('💸 Withdraw', 'trade:withdraw').row()
    .text('⬅️ Back', 'menu:main').text('🏠 Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showEarnMenu(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('💰 Earning')
    .addDescription('Earn passive income with your tokens:')
    .addLine('**Lending** - Lend tokens and earn interest')
    .addLine('**Referrals** - Earn from referring friends')
    .build()

  const keyboard = new InlineKeyboard()
    .text('🏦 Start Lending', 'earn:lending:start')
    .text('📊 My Positions', 'earn:lending:positions').row()
    .text('👥 My Referrals', 'earn:referrals:stats')
    .text('🔗 Share Code', 'earn:referrals:share').row()
    .text('⬅️ Back', 'menu:main').text('🏠 Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showInfoMenu(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('📊 Information')
    .addDescription('View your account information:')
    .addLine('**Portfolio** - Holdings and positions')
    .addLine('**Activity** - Transactions and history')
    .build()

  const keyboard = new InlineKeyboard()
    .text('💼 Holdings', 'info:holdings')
    .text('📊 Positions', 'info:positions').row()
    .text('📈 Transactions', 'info:transactions')
    .text('📋 History', 'info:history').row()
    .text('⬅️ Back', 'menu:main').text('🏠 Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showAccountMenu(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('⚙️ Account')
    .addDescription('Manage your account settings:')
    .addLine('**Wallet** - Withdraw and refresh balance')
    .addLine('**Settings** - Notifications and language')
    .addLine('**Support** - Help and support')
    .build()

  const keyboard = new InlineKeyboard()
    .text('💸 Withdraw', 'account:withdraw')
    .text('🔄 Refresh Balance', 'account:refresh').row()
    .text('🔔 Notifications', 'account:notifications')
    .text('🌐 Language', 'account:language').row()
    .text('❓ Help', 'account:help')
    .text('📞 Support', 'account:support').row()
    .text('⬅️ Back', 'menu:main').text('🏠 Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function handleBackNavigation(ctx: BotContext): Promise<void> {
  const menuHistory = ctx.session.menuHistory || []
  
  if (menuHistory.length > 0) {
    const previousMenu = menuHistory.pop()
    ctx.session.menuHistory = menuHistory
    
    switch (previousMenu) {
      case 'main':
        await showMainMenu(ctx)
        break
      case 'trade':
        await showTradeMenu(ctx)
        break
      case 'earn':
        await showEarnMenu(ctx)
        break
      case 'info':
        await showInfoMenu(ctx)
        break
      case 'account':
        await showAccountMenu(ctx)
        break
      default:
        await showMainMenu(ctx)
    }
  } else {
    await showMainMenu(ctx)
  }
}
