import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder, Formatter } from '../ui/formatters'
import { getUltraHoldings } from '../services/jupiter/ultra'
import { getTokenBySymbolOrAddress } from '../services/jupiter/tokens'
import { HoldingsService } from '../services/holdings'
import { transferInstruction } from '../services/solana/transfer'
import { signAndSendTransaction } from '../services/solana/sign'
import { address } from '@solana/kit'
import BigNumber from 'bignumber.js'

export function setupWithdrawHandlers(bot: Bot<BotContext>): void {
  // Start withdraw conversation
  bot.callbackQuery('trade:withdraw', async (ctx) => {
    await startWithdrawConversation(ctx)
  })

  // Withdraw conversation steps
  bot.callbackQuery('withdraw:select-token', async (ctx) => {
    await showTokenSelection(ctx)
  })

  bot.callbackQuery(/^withdraw:token:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const mintAddress = match[1]
    await selectToken(ctx, mintAddress)
  })

  bot.callbackQuery('withdraw:enter-amount', async (ctx) => {
    await showAmountInput(ctx)
  })

  bot.callbackQuery('withdraw:enter-custom', async (ctx) => {
    await showCustomAmountInput(ctx)
  })

  bot.callbackQuery(/^withdraw:amount:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const amount = match[1]
    await selectAmount(ctx, amount)
  })

  bot.callbackQuery('withdraw:enter-address', async (ctx) => {
    await showAddressInput(ctx)
  })

  bot.callbackQuery('withdraw:confirm', async (ctx) => {
    await showWithdrawConfirmation(ctx)
  })

  bot.callbackQuery('withdraw:execute', async (ctx) => {
    await executeWithdraw(ctx)
  })

  // Cancel withdraw
  bot.callbackQuery('withdraw:cancel', async (ctx) => {
    await cancelWithdrawConversation(ctx)
  })

  // Text input is now handled by the consolidated handler in menus/index.ts
}

async function startWithdrawConversation(ctx: BotContext): Promise<void> {
  // Initialize withdraw conversation state
  ctx.session.currentConversation = {
    type: 'withdraw',
    step: 1,
    data: {}
  }

  const message = MessageBuilder.create()
    .addTitle('💸 Withdraw Tokens')
    .addDescription('Let\'s set up your token withdrawal step by step.')
    .addEmptyLine()
    .addLine('**Step 1/4:** Select token to withdraw')
    .addInfo('💡 We\'ll show your current token holdings for easy selection.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('📋 Select Token', 'withdraw:select-token').row()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showTokenSelection(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  try {
    await ctx.editMessageText('⏳ Loading your holdings...')

    const holdingsData = await HoldingsService.getHoldingsData(ctx.wallet.address)

    const message = MessageBuilder.create()
      .addTitle('📋 Select Token to Withdraw')
      .addDescription('Choose the token you want to withdraw:')
      .addEmptyLine()

    const keyboard = new InlineKeyboard()

    // Add SOL option
    if (holdingsData.solUiAmount > 0) {
      message.addLine(`**SOL:** ${Formatter.formatTokenAmount(holdingsData.solBalance)} SOL`)
      keyboard.text(`SOL (${Formatter.formatTokenAmount(holdingsData.solBalance)})`, 'withdraw:token:So11111111111111111111111111111111111111112').row()
    }

    // Add other tokens from holdings
    for (const token of holdingsData.tokenHoldings) {
      message.addLine(`**${token.symbol}:** ${Formatter.formatTokenAmount(token.uiAmountString)} ${token.symbol}`)
      keyboard.text(`${token.symbol} (${Formatter.formatTokenAmount(token.uiAmountString)})`, `withdraw:token:${token.mint}`).row()
    }

    message.addEmptyLine()
      .addInfo('💡 Only tokens with balance > 0 are shown.')

    keyboard.text('❌ Cancel', 'withdraw:cancel')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error loading holdings:', error)
    await ctx.answerCallbackQuery('❌ Failed to load holdings')
  }
}

async function selectToken(ctx: BotContext, mintAddress: string): Promise<void> {
  try {
    let tokenInfo
    if (mintAddress === 'So11111111111111111111111111111111111111112') {
      tokenInfo = {
        symbol: 'SOL',
        mint: mintAddress,
        name: 'Solana',
        decimals: 9
      }
    } else {
      const token = await getTokenBySymbolOrAddress(mintAddress)
      if (!token) {
        await ctx.answerCallbackQuery('❌ Token not found')
        return
      }
      tokenInfo = {
        symbol: token.symbol,
        mint: token.id,
        name: token.name,
        decimals: token.decimals
      }
    }

    // Update conversation data
    ctx.session.currentConversation!.data.token = tokenInfo
    ctx.session.currentConversation!.step = 2

    const message = MessageBuilder.create()
      .addTitle('✅ Token Selected')
      .addDescription(`Selected: **${tokenInfo.symbol}** (${tokenInfo.name})`)
      .addEmptyLine()
      .addLine('**Step 2/4:** Enter amount to withdraw')
      .addInfo('💡 You can enter a specific amount or use percentage buttons.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📝 Enter Amount', 'withdraw:enter-amount').row()
      .text('❌ Cancel', 'withdraw:cancel')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error selecting token:', error)
    await ctx.answerCallbackQuery('❌ Failed to select token')
  }
}

async function showAmountInput(ctx: BotContext): Promise<void> {
  const token = ctx.session.currentConversation!.data.token!

  // Get current balance
  let currentBalance = '0'
  try {
    if (ctx.wallet?.address) {
      const balance = await HoldingsService.getTokenBalance(ctx.wallet.address, token.mint)
      currentBalance = balance
    }
  } catch (error) {
    console.error('Error getting current balance:', error)
  }

  const message = MessageBuilder.create()
    .addTitle('💰 Enter Withdraw Amount')
    .addDescription(`**Token:** ${token.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${token.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'withdraw:amount:25%')
    .text('50%', 'withdraw:amount:50%')
    .text('100%', 'withdraw:amount:100%').row()
    .text('📝 Enter Custom Amount', 'withdraw:enter-custom').row()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showCustomAmountInput(ctx: BotContext): Promise<void> {
  const token = ctx.session.currentConversation!.data.token!

  // Get current balance
  let currentBalance = '0'
  try {
    if (ctx.wallet?.address) {
      const balance = await HoldingsService.getTokenBalance(ctx.wallet.address, token.mint)
      currentBalance = balance
    }
  } catch (error) {
    console.error('Error getting current balance:', error)
  }

  const message = MessageBuilder.create()
    .addTitle('💰 Enter Custom Amount')
    .addDescription(`**Token:** ${token.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${token.symbol}`)
    .addEmptyLine()
    .addLine('**Examples:**')
    .addLine('• 1.5 (for 1.5 tokens)')
    .addLine('• 0.1 (for 0.1 tokens)')
    .addLine('• 100 (for 100 tokens)')
    .addEmptyLine()
    .addInfo('💡 Type your response in the chat.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectAmount(ctx: BotContext, amount: string): Promise<void> {
  const token = ctx.session.currentConversation!.data.token!
  
  let finalAmount = amount
  if (amount.includes('%')) {
    // Calculate percentage of current balance
    try {
      if (ctx.wallet?.address) {
        const currentBalance = await HoldingsService.getTokenBalance(ctx.wallet.address, token.mint)
        const percentage = parseFloat(amount.replace('%', '')) / 100
        const balance = parseFloat(currentBalance)
        finalAmount = (balance * percentage).toString()
      }
    } catch (error) {
      console.error('Error calculating percentage amount:', error)
      await ctx.answerCallbackQuery('❌ Failed to calculate amount')
      return
    }
  }

  // Update conversation data
  ctx.session.currentConversation!.data.amount = finalAmount
  ctx.session.currentConversation!.step = 3

  const message = MessageBuilder.create()
    .addTitle('✅ Amount Selected')
    .addDescription(`Amount: **${Formatter.formatTokenAmount(finalAmount)} ${token.symbol}**`)
    .addEmptyLine()
    .addLine('**Step 3/4:** Enter recipient address')
    .addInfo('💡 Enter the wallet address to send tokens to.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('📝 Enter Address', 'withdraw:enter-address').row()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showAddressInput(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('📍 Enter Recipient Address')
    .addDescription('Please enter the wallet address to send tokens to:')
    .addEmptyLine()
    .addLine('**Examples:**')
    .addLine('• E2nH2whxbiLNbkNFfLG21Livqs7g9VUMkCzshacqwh7m')
    .addLine('• 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM')
    .addEmptyLine()
    .addInfo('💡 Type your response in the chat.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectAddress(ctx: BotContext, address: string): Promise<void> {
  // Basic Solana address validation
  if (!address || address.length < 32 || address.length > 44) {
    await ctx.reply('❌ Invalid Solana address format. Address should be 32-44 characters long.')
    return
  }

  // Check if address contains only valid base58 characters
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]+$/
  if (!base58Regex.test(address)) {
    await ctx.reply('❌ Invalid address format. Solana addresses only contain base58 characters.')
    return
  }

  // Update conversation data
  ctx.session.currentConversation!.data.recipientAddress = address
  ctx.session.currentConversation!.step = 4

  const message = MessageBuilder.create()
    .addTitle('✅ Address Entered')
    .addDescription(`Recipient: **${address.slice(0, 8)}...${address.slice(-8)}**`)
    .addEmptyLine()
    .addLine('**Step 4/4:** Confirm withdrawal details')
    .addInfo('💡 Review all details before confirming.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('✅ Confirm Withdrawal', 'withdraw:confirm').row()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showWithdrawConfirmation(ctx: BotContext): Promise<void> {
  const { token, amount, recipientAddress } = ctx.session.currentConversation!.data

  const message = MessageBuilder.create()
    .addTitle('💸 Withdrawal Confirmation')
    .addDescription('Please review your withdrawal details:')
    .addEmptyLine()
    .addLine(`**Token:** ${token!.symbol} (${token!.name})`)
    .addLine(`**Amount:** ${Formatter.formatTokenAmount(amount!)} ${token!.symbol}`)
    .addLine(`**Recipient:** ${recipientAddress}`)
    .addEmptyLine()
    .addWarning('⚠️ This action cannot be undone. Make sure all details are correct.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('✅ Execute Withdrawal', 'withdraw:execute').row()
    .text('❌ Cancel', 'withdraw:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function executeWithdraw(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address || !ctx.wallet?.privyId) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  const { token, amount, recipientAddress } = ctx.session.currentConversation!.data

  try {
    await ctx.editMessageText('⏳ Executing withdrawal...')

    // Convert amount to native units (must be integer)
    const nativeAmount = new BigNumber(amount!).multipliedBy(10 ** token!.decimals).toFixed(0)
    const amountBigInt = BigInt(nativeAmount)

    console.log('Executing withdrawal:', {
      token: token!.symbol,
      amount: nativeAmount,
      recipient: recipientAddress,
      sender: ctx.wallet.address
    })

    // Create signer object for transfer instruction
    const signer = {
      address: ctx.wallet.address,
      signAndSendTransactions: async (transactions: any[]) => {
        // This will be handled by Privy in a real implementation
        // For now, we'll return the transactions as-is
        return transactions
      }
    } as any // Type assertion for now - will be properly implemented with Privy

    // Create transfer instruction
    const instructions = await transferInstruction(
      signer,
      amountBigInt,
      address(token!.mint),
      address(recipientAddress!)
    )

    // Sign and send transaction
    const signature = await signAndSendTransaction(
      instructions,
      [], // Signers will be handled by Privy
      ctx.wallet.address,
      'confirmed'
    )

    // Clear conversation
    ctx.session.currentConversation = undefined

    const message = MessageBuilder.create()
      .addSuccess('✅ Withdrawal Executed Successfully!')
      .addEmptyLine()
      .addLine(`**Token:** ${token!.symbol}`)
      .addLine(`**Amount:** ${Formatter.formatTokenAmount(amount!)} ${token!.symbol}`)
      .addLine(`**Recipient:** ${recipientAddress}`)
      .addLine(`**Transaction:** \`${signature}\``)
      .addEmptyLine()
      .addLink('View on Solscan', `https://solscan.io/tx/${signature}`)
      .build()

    const keyboard = new InlineKeyboard()
      .text('💸 New Withdrawal', 'trade:withdraw')
      .text('📊 Transactions', 'info:transactions').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('✅ Withdrawal completed!')
  } catch (error) {
    console.error('Error executing withdrawal:', error)
    
    const message = MessageBuilder.create()
      .addError('❌ Withdrawal Failed')
      .addEmptyLine()
      .addLine(`**Error:** ${error instanceof Error ? error.message : 'Unknown error'}`)
      .addEmptyLine()
      .addInfo('💡 Please try again or contact support if the issue persists.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('💸 Try Again', 'trade:withdraw')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('❌ Withdrawal failed')
  }
}

async function cancelWithdrawConversation(ctx: BotContext): Promise<void> {
  ctx.session.currentConversation = undefined

  const message = MessageBuilder.create()
    .addInfo('ℹ️ Withdrawal cancelled')
    .addEmptyLine()
    .addLine('You can start a new withdrawal anytime from the trading menu.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('💸 New Withdrawal', 'trade:withdraw')
    .text('🏠 Main Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery('Withdrawal cancelled')
}

export async function handleWithdrawTextInput(ctx: BotContext): Promise<void> {
  const conversation = ctx.session.currentConversation
  if (!conversation || conversation.type !== 'withdraw') return

  const text = ctx.message?.text?.trim()
  if (!text) return

  try {
    if (conversation.step === 2) {
      // Amount input
      const amount = parseFloat(text)
      if (isNaN(amount) || amount <= 0) {
        await ctx.reply('❌ Please enter a valid amount (must be greater than 0)')
        return
      }
      await selectAmount(ctx, amount.toString())
    } else if (conversation.step === 3) {
      // Address input
      await selectAddress(ctx, text)
    }
  } catch (error) {
    console.error('Error handling text input:', error)
    await ctx.reply('❌ Invalid input. Please try again.')
  }
}
