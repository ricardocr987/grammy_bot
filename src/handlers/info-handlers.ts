import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder, Formatter } from '../ui/formatters'
import { getUltraHoldings } from '../services/jupiter/ultra'
import { getTokenPrices } from '../services/jupiter/tokens'
import { HoldingsService } from '../services/holdings'
import { swapsRepository } from '../database/repositories/swaps'
import { lendingRepository } from '../database/repositories/lending'
import { limitOrdersRepository } from '../database/repositories/limitOrders'
import { dcaRepository } from '../database/repositories/dca'

export function setupInfoHandlers(bot: Bot<BotContext>): void {
  // Holdings
  bot.callbackQuery('info:holdings', async (ctx) => {
    await showHoldings(ctx)
  })

  // Positions
  bot.callbackQuery('info:positions', async (ctx) => {
    await showPositions(ctx)
  })

  // Transactions
  bot.callbackQuery('info:transactions', async (ctx) => {
    await showTransactions(ctx)
  })

  // History
  bot.callbackQuery('info:history', async (ctx) => {
    await showHistory(ctx)
  })

  // Refresh data
  bot.callbackQuery('info:refresh', async (ctx) => {
    await refreshInfoData(ctx)
  })
}

async function showHoldings(ctx: BotContext): Promise<void> {
  try {
    if (!ctx.wallet?.address) {
      await ctx.answerCallbackQuery('❌ Wallet not found')
      return
    }

    // Show loading message
    await ctx.editMessageText('⏳ Loading your holdings...')

    // Get holdings data using the service
    const holdingsData = await HoldingsService.getHoldingsData(ctx.wallet.address)
    
    // Get SOL price
    const prices = await getTokenPrices(['So11111111111111111111111111111111111111112'])
    const solPrice = prices['So11111111111111111111111111111111111111112']?.usdPrice || 0
    const solValue = parseFloat(holdingsData.solBalance) * solPrice

    const message = MessageBuilder.create()
      .addTitle('💼 My Holdings')
      .addDescription('Here are your current token holdings:')
      .addEmptyLine()
      .addLine(`**SOL Balance:** ${Formatter.formatTokenAmount(holdingsData.solBalance)} SOL`)
      .addLine(`**SOL Value:** ${Formatter.formatCurrency(solValue)}`)
      .addLine(`**SOL Price:** ${Formatter.formatCurrency(solPrice)}`)
      .addEmptyLine()

    // Add other tokens
    if (holdingsData.tokenHoldings.length > 0) {
      message.addLine('**Other Tokens:**')
      for (const token of holdingsData.tokenHoldings) {
        message.addLine(`**${token.symbol}:** ${Formatter.formatTokenAmount(token.uiAmountString)} ${token.symbol}`)
      }
      message.addEmptyLine()
    }

    message.addInfo('💡 Holdings are updated in real-time from the blockchain.')

    const keyboard = new InlineKeyboard()
      .text('🔄 Refresh', 'info:refresh')
      .text('📊 Positions', 'info:positions').row()
      .text('📈 Transactions', 'info:transactions')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error fetching holdings:', error)
    
    const message = MessageBuilder.create()
      .addTitle('❌ Error')
      .addDescription('Failed to fetch your holdings.')
      .addLine('Please try again later.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'info:holdings')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
  }
}

async function showPositions(ctx: BotContext): Promise<void> {
  try {
    const userId = ctx.from!.id

    // Get all positions
    const [lendingPositions, limitOrders, dcaOrders] = await Promise.all([
      lendingRepository.findByUserId(userId),
      limitOrdersRepository.findByUserId(userId),
      dcaRepository.findByUserId(userId)
    ])

    const message = MessageBuilder.create()
      .addTitle('📊 My Positions')
      .addDescription('Here are your active positions:')
      .addEmptyLine()

    // Lending positions
    if (lendingPositions.length > 0) {
      message.addLine('**🏦 Lending Positions:**')
      for (const position of lendingPositions) {
        const apr = position.apr || '0%'
        const earnings = (parseFloat(position.amount) * parseFloat(apr.replace('%', '')) / 100) / 365
        message.addLine(`• ${position.amount} tokens (${apr} APR)`)
        message.addLine(`  Daily: ~${Formatter.formatTokenAmount(earnings.toString())} tokens`)
      }
      message.addEmptyLine()
    }

    // Limit orders
    if (limitOrders.length > 0) {
      message.addLine('**📊 Limit Orders:**')
      for (const order of limitOrders) {
        message.addLine(`• ${order.side.toUpperCase()} ${order.inputAmount} tokens @ ${order.triggerPrice}`)
        message.addLine(`  Status: ${order.status}`)
      }
      message.addEmptyLine()
    }

    // DCA orders
    if (dcaOrders.length > 0) {
      message.addLine('**💰 DCA Orders:**')
      for (const order of dcaOrders) {
        message.addLine(`• ${order.amountPerCycle} tokens every ${order.frequency}`)
        message.addLine(`  Status: ${order.status}`)
      }
      message.addEmptyLine()
    }

    if (lendingPositions.length === 0 && limitOrders.length === 0 && dcaOrders.length === 0) {
      message.addLine('No active positions found.')
      message.addEmptyLine()
      message.addInfo('💡 Start trading, lending, or setting up DCA to see positions here.')
    }

    const keyboard = new InlineKeyboard()
      .text('💼 Holdings', 'info:holdings')
      .text('📈 Transactions', 'info:transactions').row()
      .text('🔄 Refresh', 'info:refresh')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error fetching positions:', error)
    
    const message = MessageBuilder.create()
      .addTitle('❌ Error')
      .addDescription('Failed to fetch your positions.')
      .addLine('Please try again later.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'info:positions')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
  }
}

async function showTransactions(ctx: BotContext): Promise<void> {
  try {
    const userId = ctx.from!.id

    // Get recent transactions
    const transactions = await swapsRepository.findByUserId(userId, 10)

    const message = MessageBuilder.create()
      .addTitle('📈 Recent Transactions')
      .addDescription('Here are your recent trading activities:')
      .addEmptyLine()

    if (transactions.length === 0) {
      message.addLine('No transactions found.')
      message.addEmptyLine()
      message.addInfo('💡 Start trading to see your transaction history here.')
    } else {
      for (const tx of transactions) {
        const date = new Date(tx.createdAt).toLocaleDateString()
        message.addLine(`**${tx.inputSymbol} → ${tx.outputSymbol}**`)
        message.addLine(`Amount: ${tx.inputAmount} → ${tx.outputAmount}`)
        message.addLine(`Date: ${date}`)
        message.addLine(`Status: ${tx.status}`)
        message.addEmptyLine()
      }
    }

    const keyboard = new InlineKeyboard()
      .text('💼 Holdings', 'info:holdings')
      .text('📊 Positions', 'info:positions').row()
      .text('📋 Full History', 'info:history')
      .text('🔄 Refresh', 'info:refresh').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error fetching transactions:', error)
    
    const message = MessageBuilder.create()
      .addTitle('❌ Error')
      .addDescription('Failed to fetch your transactions.')
      .addLine('Please try again later.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'info:transactions')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
  }
}

async function showHistory(ctx: BotContext): Promise<void> {
  try {
    const userId = ctx.from!.id

    // Get all historical data
    const [swaps, lending, limitOrders, dca] = await Promise.all([
      swapsRepository.findByUserId(userId, 50),
      lendingRepository.findByUserId(userId),
      limitOrdersRepository.findByUserId(userId),
      dcaRepository.findByUserId(userId)
    ])

    const message = MessageBuilder.create()
      .addTitle('📋 Complete History')
      .addDescription('Here is your complete activity history:')
      .addEmptyLine()

    // Trading history
    if (swaps.length > 0) {
      message.addLine('**🔄 Trading History:**')
      message.addLine(`Total Swaps: ${swaps.length}`)
      const totalVolume = swaps.reduce((sum, tx) => sum + parseFloat(tx.inputAmount), 0)
      message.addLine(`Total Volume: ${Formatter.formatTokenAmount(totalVolume.toString())} tokens`)
      message.addEmptyLine()
    }

    // Lending history
    if (lending.length > 0) {
      message.addLine('**🏦 Lending History:**')
      message.addLine(`Active Positions: ${lending.filter(p => p.status === 'active').length}`)
      const totalLent = lending.reduce((sum, pos) => sum + parseFloat(pos.amount), 0)
      message.addLine(`Total Lent: ${Formatter.formatTokenAmount(totalLent.toString())} tokens`)
      message.addEmptyLine()
    }

    // Orders history
    if (limitOrders.length > 0 || dca.length > 0) {
      message.addLine('**📊 Orders History:**')
      message.addLine(`Limit Orders: ${limitOrders.length}`)
      message.addLine(`DCA Orders: ${dca.length}`)
      message.addEmptyLine()
    }

    if (swaps.length === 0 && lending.length === 0 && limitOrders.length === 0 && dca.length === 0) {
      message.addLine('No activity found.')
      message.addEmptyLine()
      message.addInfo('💡 Start using the bot to see your activity history here.')
    }

    const keyboard = new InlineKeyboard()
      .text('💼 Holdings', 'info:holdings')
      .text('📊 Positions', 'info:positions').row()
      .text('📈 Transactions', 'info:transactions')
      .text('🔄 Refresh', 'info:refresh').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error fetching history:', error)
    
    const message = MessageBuilder.create()
      .addTitle('❌ Error')
      .addDescription('Failed to fetch your history.')
      .addLine('Please try again later.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'info:history')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
  }
}

async function refreshInfoData(ctx: BotContext): Promise<void> {
  await ctx.answerCallbackQuery('🔄 Refreshing data...')
  
  // Determine which page to refresh based on current message
  const message = ctx.callbackQuery?.message
  if (message && 'text' in message) {
    const text = message.text
    
    if (text?.includes('Holdings')) {
      await showHoldings(ctx)
    } else if (text?.includes('Positions')) {
      await showPositions(ctx)
    } else if (text?.includes('Transactions')) {
      await showTransactions(ctx)
    } else if (text?.includes('History')) {
      await showHistory(ctx)
    } else {
      await showHoldings(ctx)
    }
  } else {
    await showHoldings(ctx)
  }
}
