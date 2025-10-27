import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder, Formatter } from '../ui/formatters'
import { getUltraHoldings } from '../services/jupiter/ultra'
import { getTokenPrices } from '../services/jupiter/tokens'

export function setupCommands(bot: Bot<BotContext>): void {
  // Start command
  bot.command('start', async (ctx) => {
    try {
      // Handle referral parameter
      const referralCode = ctx.message?.text?.split(' ')[1]?.startsWith('ref_') 
        ? ctx.message.text.split(' ')[1].substring(4) 
        : null

      if (referralCode) {
        console.log('Referral code detected:', referralCode)
        ctx.session.referralCode = referralCode
      }

      // Get wallet info (already set by wallet middleware)
      const wallet = ctx.wallet
      if (!wallet) {
        await ctx.reply('❌ Wallet not found. Please try again.')
        return
      }

      // Get SOL balance and price in parallel
      const [holdings, prices] = await Promise.all([
        getUltraHoldings(wallet.address),
        getTokenPrices(['So11111111111111111111111111111111111111112'])
      ])
      
      const solBalance = holdings.uiAmountString
      const solPrice = prices['So11111111111111111111111111111111111111112']?.usdPrice || 0
      const balanceValue = parseFloat(solBalance) * solPrice

      const message = MessageBuilder.create()
        .addTitle('Solana · 🅴')
        .addCode(wallet.address)
        .addLine('(Tap to copy)')
        .addEmptyLine()
        .addLine(`**Balance:** ${Formatter.formatTokenAmount(solBalance)} SOL (${Formatter.formatCurrency(balanceValue)})`)
        .addSeparator()
        .addLine('Click on the Refresh button to update your current balance.')
        .addLine('Join our Telegram group @signalor and follow us on Twitter!')
        .addEmptyLine()
        .addInfo('💡 If you aren\'t already, we advise that you use any of the following bots to trade with. You will have the same wallets and settings across all bots, but it will be significantly faster due to lighter user load.')
        .addLine('Agamemnon | Achilles | Nestor | Odysseus | Menelaus | Diomedes | Paris | Helenus | Hector')
        .addEmptyLine()
        .addWarning('⚠️ We have no control over ads shown by Telegram in this bot. Do not be scammed by fake airdrops or login pages.')
        .build()

      const keyboard = new InlineKeyboard()
        .text('🔄 Refresh', 'account:refresh').row()
        .text('🔄 Trading', 'menu:trade')
        .text('💰 Earning', 'menu:earn').row()
        .text('📊 Information', 'menu:info')
        .text('⚙️ Account', 'menu:account')
      
      await ctx.reply(message, {
        reply_markup: keyboard,
        parse_mode: 'Markdown'
      })
    } catch (error) {
      console.error('Error in start command:', error)
      
      // Provide more specific error messages
      let errorMessage = 'An error occurred while setting up your wallet. Please try again later.'
      
      if (error instanceof Error) {
        if (error.message.includes('cuid2')) {
          errorMessage = 'Wallet creation failed due to configuration error. Please contact support.'
        } else if (error.message.includes('Privy')) {
          errorMessage = 'Authentication service is temporarily unavailable. Please try again in a few minutes.'
        } else if (error.message.includes('network') || error.message.includes('timeout')) {
          errorMessage = 'Network error occurred. Please check your connection and try again.'
        }
      }
      
      await ctx.reply(`❌ ${errorMessage}`)
    }
  })

  // Help command
  bot.command('help', async (ctx) => {
    const message = MessageBuilder.create()
      .addTitle('❓ Help & Support')
      .addDescription('Here\'s how to use Signalor Bot:')
      .addLine('**Trading**')
      .addLine('• Use /start to see your wallet balance')
      .addLine('• Click "Trading" to access swap, DCA, and limit orders')
      .addLine('• Quick swaps for SOL/USDC are available')
      .addEmptyLine()
      .addLine('**Earning**')
      .addLine('• Lend your tokens to earn interest')
      .addLine('• Share your referral code to earn rewards')
      .addEmptyLine()
      .addLine('**Information**')
      .addLine('• View your holdings and positions')
      .addLine('• Check transaction history')
      .addEmptyLine()
      .addLine('**Support**')
      .addLine('• Join our Telegram group: @signalor')
      .addLine('• Follow us on Twitter for updates')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🏠 Main Menu', 'menu:main')
      .text('📞 Support', 'account:support')

    await ctx.reply(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
  })

  // Menu command
  bot.command('menu', async (ctx) => {
    await showMainMenu(ctx)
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

  await ctx.reply(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
}