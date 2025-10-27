import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder, Formatter, DcaMessageFormatter } from '../ui/formatters'
import { getTokenBySymbolOrAddress } from '../services/jupiter/tokens'
import { createRecurringOrder, executeRecurringOrder, cancelRecurringOrder, getRecurringOrders } from '../services/jupiter/recurring'
import { dcaRepository } from '../database/repositories/dca'
import { signTransaction } from '../services/privy'
import { HoldingsService } from '../services/holdings'
import BigNumber from 'bignumber.js'

export function setupDcaHandlers(bot: Bot<BotContext>): void {
  // DCA strategy creation
  bot.callbackQuery('trade:dca', async (ctx) => {
    await startDcaConversation(ctx)
  })

  // DCA conversation steps
  bot.callbackQuery('dca:select-input', async (ctx) => {
    await showInputTokenSelection(ctx)
  })

  bot.callbackQuery(/^dca:input:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const mintAddress = match[1]
    await selectInputToken(ctx, mintAddress)
  })

  bot.callbackQuery('dca:enter-output', async (ctx) => {
    await showOutputTokenInput(ctx)
  })

  bot.callbackQuery(/^dca:output:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const outputToken = match[1]
    await selectOutputToken(ctx, outputToken)
  })

  bot.callbackQuery('dca:enter-amount', async (ctx) => {
    await showAmountInput(ctx)
  })

  bot.callbackQuery(/^dca:amount:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const amount = match[1]
    await selectAmount(ctx, amount)
  })

  bot.callbackQuery('dca:select-frequency', async (ctx) => {
    await showFrequencySelection(ctx)
  })

  bot.callbackQuery(/^dca:frequency:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const frequency = match[1]
    await selectFrequency(ctx, frequency)
  })

  bot.callbackQuery('dca:enter-cycles', async (ctx) => {
    await showCyclesInput(ctx)
  })

  bot.callbackQuery(/^dca:cycles:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const cycles = match[1]
    await selectCycles(ctx, cycles)
  })

  bot.callbackQuery('dca:execute', async (ctx) => {
    await executeDcaStrategy(ctx)
  })

  // DCA management
  bot.callbackQuery('dca:manage', async (ctx) => {
    await showDcaManagement(ctx)
  })

  bot.callbackQuery(/^dca:view:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const strategyId = match[1]
    await viewDcaStrategy(ctx, strategyId)
  })

  bot.callbackQuery(/^dca:pause:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const strategyId = match[1]
    await pauseDcaStrategy(ctx, strategyId)
  })

  bot.callbackQuery(/^dca:resume:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const strategyId = match[1]
    await resumeDcaStrategy(ctx, strategyId)
  })

  bot.callbackQuery(/^dca:cancel:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const strategyId = match[1]
    await cancelDcaStrategy(ctx, strategyId)
  })

  // Cancel DCA
  bot.callbackQuery('dca:cancel-conversation', async (ctx) => {
    await cancelDcaConversation(ctx)
  })

  // Text input is now handled by the consolidated handler in menus/index.ts
}

async function startDcaConversation(ctx: BotContext): Promise<void> {
  // Initialize DCA conversation state
  ctx.session.currentConversation = {
    type: 'dca',
    step: 1,
    messageId: ctx.callbackQuery?.message?.message_id,
    data: {}
  }

  // Go directly to input token selection
  await showInputTokenSelection(ctx)
}

async function showInputTokenSelection(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  try {
    await ctx.editMessageText('⏳ Loading your holdings...')

    const holdingsData = await HoldingsService.getHoldingsData(ctx.wallet.address)

    const message = MessageBuilder.create()
      .addTitle('📋 Select Input Token for DCA')
      .addDescription('Choose the token you want to DCA from:')
      .addEmptyLine()

    const keyboard = new InlineKeyboard()

    // Add SOL option
    if (holdingsData.solUiAmount > 0) {
      message.addLine(`**SOL:** ${Formatter.formatTokenAmount(holdingsData.solBalance)} SOL`)
      keyboard.text(`SOL (${Formatter.formatTokenAmount(holdingsData.solBalance)})`, 'dca:input:So11111111111111111111111111111111111111112').row()
    }

    // Add other tokens from holdings
    for (const token of holdingsData.tokenHoldings) {
      message.addLine(`**${token.symbol}:** ${Formatter.formatTokenAmount(token.uiAmountString)} ${token.symbol}`)
      keyboard.text(`${token.symbol} (${Formatter.formatTokenAmount(token.uiAmountString)})`, `dca:input:${token.mint}`).row()
    }

    message.addEmptyLine()
      .addInfo('💡 Only tokens with balance > 0 are shown.')
      .addInfo('⚡ Output token selection will appear automatically after selection.')

    keyboard.text('❌ Cancel', 'dca:cancel-conversation')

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

async function selectInputToken(ctx: BotContext, mintAddress: string): Promise<void> {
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
    ctx.session.currentConversation!.data.inputToken = tokenInfo
    ctx.session.currentConversation!.step = 2

    // Auto-advance to output token selection
    await showOutputTokenInput(ctx)
  } catch (error) {
    console.error('Error selecting input token:', error)
    await ctx.answerCallbackQuery('❌ Failed to select token')
  }
}

async function showOutputTokenInput(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('📝 Enter Output Token')
    .addDescription('Please type the symbol or mint address of the token you want to DCA into:')
    .addEmptyLine()
    .addLine('**Examples:**')
    .addLine('• USDC')
    .addLine('• SOL')
    .addLine('• EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')
    .addEmptyLine()
    .addInfo('💡 Type your response in the chat. Amount selection will appear automatically.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('❌ Cancel', 'dca:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectOutputToken(ctx: BotContext, outputToken: string): Promise<void> {
  try {
    const token = await getTokenBySymbolOrAddress(outputToken)
    if (!token) {
      await ctx.answerCallbackQuery('❌ Token not found. Please try again.')
      return
    }

    const tokenInfo = {
      symbol: token.symbol,
      mint: token.id,
      name: token.name,
      decimals: token.decimals
    }

    // Update conversation data
    ctx.session.currentConversation!.data.outputToken = tokenInfo
    ctx.session.currentConversation!.step = 3

    const message = MessageBuilder.create()
      .addTitle('✅ Output Token Selected')
      .addDescription(`Selected: **${tokenInfo.symbol}** (${tokenInfo.name})`)
      .addEmptyLine()
      .addLine('**Step 3/4:** Enter amount to DCA')
      .addInfo('💡 You can enter a specific amount or use percentage buttons.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📝 Enter Amount', 'dca:enter-amount').row()
      .text('❌ Cancel', 'dca:cancel-conversation')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error selecting output token:', error)
    await ctx.answerCallbackQuery('❌ Failed to select token')
  }
}

async function handleOutputTokenTextInput(ctx: BotContext, outputToken: string): Promise<void> {
  try {
    const token = await getTokenBySymbolOrAddress(outputToken)
    if (!token) {
      await ctx.reply('❌ Token not found. Please try again.')
      return
    }

    const tokenInfo = {
      symbol: token.symbol,
      mint: token.id,
      name: token.name,
      decimals: token.decimals
    }

    // Update conversation data
    ctx.session.currentConversation!.data.outputToken = tokenInfo
    ctx.session.currentConversation!.step = 3

    // Auto-advance to amount selection - edit the same message
    await showAmountInputForTextInput(ctx)
  } catch (error) {
    console.error('Error handling output token text input:', error)
    await ctx.reply('❌ Failed to select token. Please try again.')
  }
}

async function showAmountInputForTextInput(ctx: BotContext): Promise<void> {
  const inputToken = ctx.session.currentConversation!.data.inputToken!

  // Get current balance
  let currentBalance = '0'
  try {
    if (ctx.wallet?.address) {
      const balance = await HoldingsService.getTokenBalance(ctx.wallet.address, inputToken.mint)
      currentBalance = balance
    }
  } catch (error) {
    console.error('Error getting current balance:', error)
  }

  const message = MessageBuilder.create()
    .addTitle('💰 Enter DCA Amount')
    .addDescription(`**Amount per cycle:** ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo('⚡ This amount will be swapped each cycle. Type an amount directly or use percentage buttons.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'dca:amount:25%')
    .text('50%', 'dca:amount:50%')
    .text('100%', 'dca:amount:100%').row()
    .text('❌ Cancel', 'dca:cancel-conversation')

  // Try to edit the conversation message, fallback to reply if no message ID
  const conversation = ctx.session.currentConversation
  if (conversation?.messageId) {
    try {
      await ctx.api.editMessageText(ctx.chat!.id, conversation.messageId, message, {
        reply_markup: keyboard,
        parse_mode: 'Markdown'
      })
    } catch (error) {
      // If editing fails, send a new message and update the stored message ID
      const sentMessage = await ctx.reply(message, {
        reply_markup: keyboard,
        parse_mode: 'Markdown'
      })
      conversation.messageId = sentMessage.message_id
    }
  } else {
    // Fallback to reply if no message ID stored
    const sentMessage = await ctx.reply(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    if (conversation) {
      conversation.messageId = sentMessage.message_id
    }
  }
}

async function showAmountInput(ctx: BotContext): Promise<void> {
  const inputToken = ctx.session.currentConversation!.data.inputToken!

  // Get current balance
  let currentBalance = '0'
  try {
    if (ctx.wallet?.address) {
      const balance = await HoldingsService.getTokenBalance(ctx.wallet.address, inputToken.mint)
      currentBalance = balance
    }
  } catch (error) {
    console.error('Error getting current balance:', error)
  }

  const message = MessageBuilder.create()
    .addTitle('💰 Enter DCA Amount')
    .addDescription(`**Amount per cycle:** ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo('⚡ This amount will be swapped each cycle. Type an amount directly or use percentage buttons.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'dca:amount:25%')
    .text('50%', 'dca:amount:50%')
    .text('100%', 'dca:amount:100%').row()
    .text('❌ Cancel', 'dca:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectAmount(ctx: BotContext, amount: string): Promise<void> {
  const inputToken = ctx.session.currentConversation!.data.inputToken!
  
  let finalAmount = amount
  if (amount.includes('%')) {
    // Calculate percentage of current balance
    try {
      if (ctx.wallet?.address) {
        const currentBalance = await HoldingsService.getTokenBalance(ctx.wallet.address, inputToken.mint)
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
  ctx.session.currentConversation!.step = 4

  // Auto-advance to frequency selection
  await showFrequencySelection(ctx)
}

async function showFrequencySelection(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('📅 Select DCA Frequency')
    .addDescription('How often should the DCA strategy execute?')
    .addEmptyLine()
    .addLine('**Available Frequencies:**')
    .addLine('• 5 Minutes - Execute every 5 minutes')
    .addLine('• Daily - Execute every day')
    .addLine('• Weekly - Execute every week')
    .addLine('• Monthly - Execute every month')
    .addEmptyLine()
    .addInfo('💡 You can pause or cancel the strategy anytime.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('⏰ 5 Minutes', 'dca:frequency:5min').row()
    .text('📅 Daily', 'dca:frequency:daily').row()
    .text('📆 Weekly', 'dca:frequency:weekly').row()
    .text('🗓️ Monthly', 'dca:frequency:monthly').row()
    .text('❌ Cancel', 'dca:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectFrequency(ctx: BotContext, frequency: string): Promise<void> {
  // Update conversation data
  ctx.session.currentConversation!.data.frequency = frequency as '5min' | 'daily' | 'weekly' | 'monthly'
  ctx.session.currentConversation!.step = 5

  // Auto-advance to cycles selection
  await showCyclesInput(ctx)
}

async function showCyclesInput(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('🔄 Select Number of Cycles')
    .addDescription('How many times should the DCA strategy execute?')
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo('💡 You can set a custom number of cycles or leave it unlimited.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('5 cycles', 'dca:cycles:5')
    .text('10 cycles', 'dca:cycles:10')
    .text('20 cycles', 'dca:cycles:20').row()
    .text('50 cycles', 'dca:cycles:50')
    .text('100 cycles', 'dca:cycles:100')
    .text('Unlimited', 'dca:cycles:unlimited').row()
    .text('📝 Enter Custom', 'dca:enter-cycles').row()
    .text('❌ Cancel', 'dca:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectCycles(ctx: BotContext, cycles: string): Promise<void> {
  // Update conversation data
  ctx.session.currentConversation!.data.totalCycles = cycles === 'unlimited' ? -1 : parseInt(cycles)
  ctx.session.currentConversation!.step = 6

  // Show summary and execute
  await showDcaSummary(ctx)
}

async function showDcaSummary(ctx: BotContext): Promise<void> {
  const { inputToken, outputToken, amount, frequency, totalCycles } = ctx.session.currentConversation!.data

  const message = DcaMessageFormatter.formatDcaSummary({
    inputToken: inputToken!.symbol,
    outputToken: outputToken!.symbol,
    amount: amount!,
    frequency: frequency!,
    totalCycles: totalCycles!
  })

  const keyboard = new InlineKeyboard()
    .text('✅ Create DCA Strategy', 'dca:execute').row()
    .text('❌ Cancel', 'dca:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function validateDcaRequirements(
  inputToken: { symbol: string; mint: string; decimals: number },
  outputToken: { symbol: string; mint: string; decimals: number },
  amount: string,
  totalCycles: number
): Promise<string | null> {
  try {
    // Check if tokens are Token-2022 (not supported)
    if (isToken2022(inputToken.mint) || isToken2022(outputToken.mint)) {
      return '❌ **Token-2022 tokens are not supported**\n\nJupiter Recurring API currently only supports standard SPL tokens. Please use standard tokens like SOL, USDC, USDT, etc.'
    }

    // Convert amount to number for validation
    const amountNumber = parseFloat(amount)
    if (isNaN(amountNumber) || amountNumber <= 0) {
      return '❌ **Invalid amount**\n\nPlease enter a valid amount greater than 0.'
    }

    // Check minimum number of orders (minimum 2)
    if (totalCycles !== -1 && totalCycles < 2) {
      return '❌ **Minimum 2 orders required**\n\nTime-based DCA strategies require at least 2 orders. Please increase the number of cycles.'
    }

    // Check minimum amount per order ($50 USD equivalent)
    // For now, we'll use a simple check - in production, you'd want to get real USD prices
    const minAmountPerOrder = 50 // $50 USD
    if (amountNumber < minAmountPerOrder) {
      return `❌ **Minimum $50 per order required**\n\nEach DCA cycle must be at least $50 USD equivalent. Your current amount: $${amountNumber.toFixed(2)}\n\nPlease increase the amount per cycle.`
    }

    // Check minimum total amount ($100 USD equivalent)
    const totalAmount = amountNumber * (totalCycles === -1 ? 1000 : totalCycles) // Use 1000 as max for unlimited
    const minTotalAmount = 100 // $100 USD
    if (totalAmount < minTotalAmount) {
      return `❌ **Minimum $100 total required**\n\nTotal DCA amount must be at least $100 USD equivalent.\n\nYour total: $${totalAmount.toFixed(2)}\nPlease increase the amount or number of cycles.`
    }

    return null // No validation errors
  } catch (error) {
    console.error('Error validating DCA requirements:', error)
    return '❌ **Validation error**\n\nUnable to validate DCA requirements. Please try again.'
  }
}

// @to-do
function isToken2022(mint: string): boolean {
  return false
}

async function executeDcaStrategy(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address || !ctx.wallet?.privyId) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  const { inputToken, outputToken, amount, frequency, totalCycles } = ctx.session.currentConversation!.data

  try {
    await ctx.editMessageText('⏳ Creating DCA strategy...')

    // Validate minimum requirements
    const validationError = await validateDcaRequirements(inputToken!, outputToken!, amount!, totalCycles!)
    if (validationError) {
      const message = MessageBuilder.create()
        .addError('❌ DCA Strategy Requirements Not Met')
        .addEmptyLine()
        .addLine(validationError)
        .addEmptyLine()
        .addInfo('💡 Please adjust your DCA parameters and try again.')
        .build()

      const keyboard = new InlineKeyboard()
        .text('🔄 Try Again', 'trade:dca')
        .text('🏠 Main Menu', 'menu:main')

      await ctx.editMessageText(message, {
        reply_markup: keyboard,
        parse_mode: 'Markdown'
      })
      await ctx.answerCallbackQuery('❌ Requirements not met')
      return
    }

    // Convert UI amount to native token units
    const nativeAmount = new BigNumber(amount!).multipliedBy(10 ** inputToken!.decimals).toFixed(0)

    // Convert frequency to interval (in seconds)
    const frequencyToInterval: Record<string, number> = {
      '5min': 5 * 60, // 5 minutes in seconds
      'daily': 24 * 60 * 60, // 1 day in seconds
      'weekly': 7 * 24 * 60 * 60, // 1 week in seconds
      'monthly': 30 * 24 * 60 * 60 // 1 month in seconds (approximate)
    }

    const interval = frequencyToInterval[frequency!]
    const numberOfOrders = totalCycles === -1 ? 1000 : (totalCycles || 10) // Use 1000 as max for unlimited

    // Create recurring order - matches Jupiter API structure exactly
    const createRequest = {
      user: ctx.wallet.address,
      inputMint: inputToken!.mint,
      outputMint: outputToken!.mint,
      params: {
        time: {
          inAmount: parseInt(nativeAmount),
          numberOfOrders,
          interval
        }
      }
    }

    const createResponse = await createRecurringOrder(createRequest)

    if (!createResponse.transaction) {
      throw new Error('Failed to create recurring order')
    }

    // Sign transaction
    const signedTransaction = await signTransaction(ctx.wallet.privyId, createResponse.transaction)
    if (!signedTransaction) {
      throw new Error('Failed to sign transaction')
    }

    // Execute recurring order
    const executeResponse = await executeRecurringOrder({
      requestId: createResponse.requestId,
      signedTransaction
    })

    if (executeResponse.status !== 'Success') {
      throw new Error(executeResponse.error || 'DCA strategy creation failed')
    }

    // Save to database
    const dcaEvent = {
      id: executeResponse.order || createResponse.requestId,
      userId: ctx.from!.id,
      walletAddress: ctx.wallet.address,
      inputMint: inputToken!.mint,
      outputMint: outputToken!.mint,
      amountPerCycle: amount!,
      frequency: frequency as '5min' | 'daily' | 'weekly' | 'monthly',
      totalCycles: totalCycles!,
      orderKey: executeResponse.order || createResponse.requestId,
      recurringType: 'time',
      userPubkey: ctx.wallet.address,
      depositSignature: executeResponse.signature,
      requestId: createResponse.requestId
    }

    await dcaRepository.create(dcaEvent)

    // Clear conversation
    ctx.session.currentConversation = undefined

    const message = DcaMessageFormatter.formatDcaResult({
      success: true,
      strategyId: executeResponse.order || createResponse.requestId,
      message: 'DCA strategy created successfully!'
    })

    const keyboard = new InlineKeyboard()
      .text('📊 View Strategies', 'dca:manage')
      .text('🔄 New DCA', 'trade:dca').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('✅ DCA strategy created!')

  } catch (error) {
    console.error('Error creating DCA strategy:', error)
    
    const message = DcaMessageFormatter.formatDcaResult({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    })

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'trade:dca')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('❌ DCA strategy creation failed')
  }
}

async function showDcaManagement(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  try {
    const strategies = await dcaRepository.findByUserId(ctx.from!.id, 10, 0)
    const stats = await dcaRepository.getDcaStatsByUser(ctx.from!.id)

    const message = MessageBuilder.create()
      .addTitle('📊 DCA Strategies')
      .addDescription(`**Total Strategies:** ${stats.totalStrategies}`)
      .addLine(`**Active:** ${stats.activeStrategies}`)
      .addLine(`**Paused:** ${stats.pausedStrategies}`)
      .addLine(`**Completed:** ${stats.completedStrategies}`)
      .addLine(`**Cycles Executed:** ${stats.totalCyclesExecuted}`)
      .addEmptyLine()

    if (strategies.length === 0) {
      message.addInfo('No DCA strategies found. Create your first one!')
    } else {
      message.addLine('**Your Strategies:**')
      strategies.forEach((strategy, index) => {
        message.addLine(`${index + 1}. **${strategy.inputMint} → ${strategy.outputMint}**`)
        message.addLine(`   Amount: ${strategy.amountPerCycle} per cycle`)
        message.addLine(`   Frequency: ${Formatter.formatFrequency(strategy.frequency)}`)
        message.addLine(`   Status: ${Formatter.formatStatus(strategy.status)}`)
        message.addLine(`   Cycles: ${strategy.cyclesExecuted}/${strategy.totalCycles === -1 ? '∞' : strategy.totalCycles}`)
        message.addEmptyLine()
      })
    }

    const keyboard = new InlineKeyboard()
    .text('🔄 New DCA', 'trade:dca')
    .text('📊 View All', 'dca:view-all').row()
    .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error loading DCA strategies:', error)
    await ctx.answerCallbackQuery('❌ Failed to load strategies')
  }
}

async function viewDcaStrategy(ctx: BotContext, strategyId: string): Promise<void> {
  try {
    const strategy = await dcaRepository.findById(strategyId)
    if (!strategy) {
      await ctx.answerCallbackQuery('❌ Strategy not found')
      return
    }

    const message = MessageBuilder.create()
      .addTitle('📊 DCA Strategy Details')
      .addLine(`**Strategy ID:** \`${strategy.id}\``)
      .addLine(`**Input Token:** ${strategy.inputMint}`)
      .addLine(`**Output Token:** ${strategy.outputMint}`)
      .addLine(`**Amount per cycle:** ${strategy.amountPerCycle}`)
      .addLine(`**Frequency:** ${Formatter.formatFrequency(strategy.frequency)}`)
      .addLine(`**Status:** ${Formatter.formatStatus(strategy.status)}`)
      .addLine(`**Cycles executed:** ${strategy.cyclesExecuted}/${strategy.totalCycles === -1 ? '∞' : strategy.totalCycles}`)
      .addLine(`**Created:** ${Formatter.formatDate(strategy.createdAt)}`)
      
    if (strategy.lastExecutionAt) {
      message.addLine(`**Last execution:** ${Formatter.formatDate(strategy.lastExecutionAt)}`)
    }
    
    message.addEmptyLine()

    const keyboard = new InlineKeyboard()
    
    if (strategy.status === 'active') {
      keyboard.text('⏸️ Pause', `dca:pause:${strategyId}`)
    } else if (strategy.status === 'paused') {
      keyboard.text('▶️ Resume', `dca:resume:${strategyId}`)
    }
    
    keyboard.text('❌ Cancel Strategy', `dca:cancel:${strategyId}`).row()
    .text('📊 Back to Strategies', 'dca:manage')
    .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error viewing DCA strategy:', error)
    await ctx.answerCallbackQuery('❌ Failed to load strategy')
  }
}

async function pauseDcaStrategy(ctx: BotContext, strategyId: string): Promise<void> {
  try {
    await dcaRepository.updateStatus(strategyId, 'paused')
    
    const message = MessageBuilder.create()
      .addSuccess('✅ DCA strategy paused')
      .addEmptyLine()
      .addLine('The strategy will stop executing new cycles.')
      .addLine('You can resume it anytime from the management menu.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('▶️ Resume', `dca:resume:${strategyId}`)
      .text('📊 Back to Strategies', 'dca:manage').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('Strategy paused')
  } catch (error) {
    console.error('Error pausing DCA strategy:', error)
    await ctx.answerCallbackQuery('❌ Failed to pause strategy')
  }
}

async function resumeDcaStrategy(ctx: BotContext, strategyId: string): Promise<void> {
  try {
    await dcaRepository.updateStatus(strategyId, 'active')
    
    const message = MessageBuilder.create()
      .addSuccess('✅ DCA strategy resumed')
      .addEmptyLine()
      .addLine('The strategy will continue executing cycles.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('⏸️ Pause', `dca:pause:${strategyId}`)
      .text('📊 Back to Strategies', 'dca:manage').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('Strategy resumed')
  } catch (error) {
    console.error('Error resuming DCA strategy:', error)
    await ctx.answerCallbackQuery('❌ Failed to resume strategy')
  }
}

async function cancelDcaStrategy(ctx: BotContext, strategyId: string): Promise<void> {
  try {
    const strategy = await dcaRepository.findById(strategyId)
    if (!strategy) {
      await ctx.answerCallbackQuery('❌ Strategy not found')
      return
    }

    // Cancel on Jupiter side
    if (strategy.orderKey) {
      try {
        await cancelRecurringOrder({
          user: strategy.walletAddress,
          order: strategy.orderKey,
          recurringType: 'time'
        })
      } catch (error) {
        console.error('Error canceling on Jupiter:', error)
        // Continue with local cancellation even if Jupiter fails
      }
    }

    // Update local status
    await dcaRepository.updateStatus(strategyId, 'cancelled')
    
    const message = MessageBuilder.create()
      .addSuccess('✅ DCA strategy cancelled')
      .addEmptyLine()
      .addLine('The strategy has been permanently cancelled.')
      .addLine('Any remaining funds will be returned to your wallet.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📊 Back to Strategies', 'dca:manage')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('Strategy cancelled')
  } catch (error) {
    console.error('Error cancelling DCA strategy:', error)
    await ctx.answerCallbackQuery('❌ Failed to cancel strategy')
  }
}

async function cancelDcaConversation(ctx: BotContext): Promise<void> {
  ctx.session.currentConversation = undefined

  const message = MessageBuilder.create()
    .addInfo('ℹ️ DCA strategy creation cancelled')
    .addEmptyLine()
    .addLine('You can start a new DCA strategy anytime from the trading menu.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('🔄 New DCA', 'trade:dca')
    .text('🏠 Main Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery('DCA creation cancelled')
}

export async function handleDcaTextInput(ctx: BotContext): Promise<void> {
  const conversation = ctx.session.currentConversation
  if (!conversation || conversation.type !== 'dca') return

  const text = ctx.message?.text?.trim()
  if (!text) return

  // Store the message ID for editing if not already stored
  if (!conversation.messageId && ctx.message?.message_id) {
    conversation.messageId = ctx.message.message_id
  }

  try {
    if (conversation.step === 2) {
      // Output token input
      await handleOutputTokenTextInput(ctx, text)
    } else if (conversation.step === 3) {
      // Amount input - user can type amount directly
      const amount = parseFloat(text)
      if (isNaN(amount) || amount <= 0) {
        await ctx.reply('❌ Please enter a valid amount (must be greater than 0)')
        return
      }
      await selectAmount(ctx, amount.toString())
    } else if (conversation.step === 5) {
      // Cycles input
      const cycles = parseInt(text)
      if (isNaN(cycles) || cycles < 1) {
        await ctx.reply('❌ Please enter a valid number of cycles (minimum 1)')
        return
      }
      await selectCycles(ctx, cycles.toString())
    }
  } catch (error) {
    console.error('Error handling DCA text input:', error)
    await ctx.reply('❌ Invalid input. Please try again.')
  }
}
