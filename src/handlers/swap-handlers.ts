import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder, Formatter } from '../ui/formatters'
import { getUltraHoldings } from '../services/jupiter/ultra'
import { getTokenBySymbolOrAddress, searchTokens } from '../services/jupiter/tokens'
import { getUltraOrder, executeUltraOrder } from '../services/jupiter/ultra'
import { swapsRepository } from '../database/repositories/swaps'
// Removed mappers import - now using direct Jupiter API response mapping
import { signTransaction } from '../services/privy'
import { HoldingsService } from '../services/holdings'
import BigNumber from 'bignumber.js'

export function setupSwapHandlers(bot: Bot<BotContext>): void {
  // Custom swap flow
  bot.callbackQuery('trade:swap', async (ctx) => {
    await startSwapConversation(ctx)
  })

  // Quick swap handlers
  bot.callbackQuery(/^trade:quick:(\w+):(\w+)$/, async (ctx) => {
    const match = ctx.match!
    const inputSymbol = match[1]
    const outputSymbol = match[2]
    await startQuickSwap(ctx, inputSymbol, outputSymbol)
  })

  // Swap conversation steps
  bot.callbackQuery('swap:select-input', async (ctx) => {
    await showInputTokenSelection(ctx)
  })

  bot.callbackQuery(/^swap:input:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const mintAddress = match[1]
    await selectInputToken(ctx, mintAddress)
  })

  bot.callbackQuery('swap:enter-output', async (ctx) => {
    await showOutputTokenInput(ctx)
  })

  bot.callbackQuery(/^swap:output:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const outputToken = match[1]
    await selectOutputToken(ctx, outputToken)
  })

  bot.callbackQuery('swap:enter-amount', async (ctx) => {
    await showAmountInput(ctx)
  })

  bot.callbackQuery(/^swap:amount:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const amount = match[1]
    await selectAmount(ctx, amount)
  })

  bot.callbackQuery('swap:execute', async (ctx) => {
    await executeSwap(ctx)
  })

  // Cancel swap
  bot.callbackQuery('swap:cancel', async (ctx) => {
    await cancelSwapConversation(ctx)
  })

  // Text input is now handled by the consolidated handler in menus/index.ts
}

async function startSwapConversation(ctx: BotContext): Promise<void> {
  // Initialize swap conversation state
  ctx.session.currentConversation = {
    type: 'swap',
    step: 1,
    messageId: ctx.callbackQuery?.message?.message_id,
    data: {}
  }

  // Go directly to input token selection
  await showInputTokenSelection(ctx)
}

async function startQuickSwap(ctx: BotContext, inputSymbol: string, outputSymbol: string): Promise<void> {
  if (!ctx.wallet?.address) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  try {
    // Get holdings to find the input token
    const holdings = await getUltraHoldings(ctx.wallet.address)
    
    // Find SOL token (assuming it's the first one in holdings)
    const solToken = {
      symbol: 'SOL',
      mint: 'So11111111111111111111111111111111111111112',
      name: 'Solana',
      decimals: 9
    }

    // Get output token info
    const outputToken = await getTokenBySymbolOrAddress(outputSymbol)
    if (!outputToken) {
      await ctx.answerCallbackQuery('❌ Output token not found')
      return
    }

    const outputTokenInfo = {
      symbol: outputToken.symbol,
      mint: outputToken.id,
      name: outputToken.name,
      decimals: outputToken.decimals
    }

    // Set up quick swap conversation
    ctx.session.currentConversation = {
      type: 'swap',
      step: 3, // Skip to amount selection
      data: {
        inputToken: inputSymbol === 'SOL' ? solToken : outputTokenInfo,
        outputToken: inputSymbol === 'SOL' ? outputTokenInfo : solToken
      }
    }

    await showAmountInput(ctx)
  } catch (error) {
    console.error('Error starting quick swap:', error)
    await ctx.answerCallbackQuery('❌ Failed to load token data')
  }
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
      .addTitle('📋 Select Input Token')
      .addDescription('Choose the token you want to swap from:')
      .addEmptyLine()

    const keyboard = new InlineKeyboard()

    // Add SOL option
    if (holdingsData.solUiAmount > 0) {
      message.addLine(`**SOL:** ${Formatter.formatTokenAmount(holdingsData.solBalance)} SOL`)
      keyboard.text(`SOL (${Formatter.formatTokenAmount(holdingsData.solBalance)})`, 'swap:input:So11111111111111111111111111111111111111112').row()
    }

    // Add other tokens from holdings
    for (const token of holdingsData.tokenHoldings) {
      message.addLine(`**${token.symbol}:** ${Formatter.formatTokenAmount(token.uiAmountString)} ${token.symbol}`)
      keyboard.text(`${token.symbol} (${Formatter.formatTokenAmount(token.uiAmountString)})`, `swap:input:${token.mint}`).row()
    }

    message.addEmptyLine()
      .addInfo('💡 Only tokens with balance > 0 are shown.')
      .addInfo('⚡ Output token selection will appear automatically after selection.')

    keyboard.text('❌ Cancel', 'swap:cancel')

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
    .addDescription('Please type the symbol or mint address of the token you want to receive:')
    .addEmptyLine()
    .addLine('**Examples:**')
    .addLine('• USDC')
    .addLine('• SOL')
    .addLine('• EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')
    .addEmptyLine()
    .addInfo('💡 Type your response in the chat. Amount selection will appear automatically.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('❌ Cancel', 'swap:cancel')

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
      .addLine('**Step 3/4:** Enter amount to swap')
      .addInfo('💡 You can enter a specific amount or use percentage buttons.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📝 Enter Amount', 'swap:enter-amount').row()
      .text('❌ Cancel', 'swap:cancel')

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

async function showAmountInput(ctx: BotContext): Promise<void> {
  const inputToken = ctx.session.currentConversation!.data.inputToken!
  const outputToken = ctx.session.currentConversation!.data.outputToken!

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
    .addTitle('💰 Enter Swap Amount')
    .addDescription(`**From:** ${inputToken.symbol} → **To:** ${outputToken.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo('⚡ Swap will execute automatically after selecting amount')
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'swap:amount:25%')
    .text('50%', 'swap:amount:50%')
    .text('100%', 'swap:amount:100%').row()
    .text('📝 Enter Custom Amount', 'swap:enter-custom').row()
    .text('❌ Cancel', 'swap:cancel')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function showAmountInputForTextInput(ctx: BotContext): Promise<void> {
  const inputToken = ctx.session.currentConversation!.data.inputToken!
  const outputToken = ctx.session.currentConversation!.data.outputToken!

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
    .addTitle('💰 Enter Swap Amount')
    .addDescription(`**From:** ${inputToken.symbol} → **To:** ${outputToken.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo('⚡ Swap will execute automatically after selecting amount')
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'swap:amount:25%')
    .text('50%', 'swap:amount:50%')
    .text('100%', 'swap:amount:100%').row()
    .text('📝 Enter Custom Amount', 'swap:enter-custom').row()
    .text('❌ Cancel', 'swap:cancel')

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

  // Auto-execute the swap
  await executeSwap(ctx)
}

async function executeSwap(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address || !ctx.wallet?.privyId) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  const { inputToken, outputToken, amount } = ctx.session.currentConversation!.data

  try {
    await ctx.editMessageText('⏳ Executing swap...')

    // Convert UI amount to native token units
    const nativeAmount = new BigNumber(amount!).multipliedBy(10 ** inputToken!.decimals).toFixed(0);

    // Get Ultra order - amount should be in native token units
    console.log('Getting Ultra order:', {
      inputMint: inputToken!.mint,
      outputMint: outputToken!.mint,
      amount: nativeAmount.toString(),
      taker: ctx.wallet.address
    })

    let orderResponse
    try {
      orderResponse = await getUltraOrder(
        inputToken!.mint,
        outputToken!.mint,
        nativeAmount.toString(),
        ctx.wallet.address
      )
    } catch (error) {
      console.error('Ultra API error:', error)
      throw new Error(`Ultra API error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    if (!orderResponse.transaction) {
      console.error('Ultra order response:', orderResponse)
      throw new Error(`Failed to get Ultra order: ${orderResponse.errorMessage || 'No transaction returned'}`)
    }

    // Sign transaction
    const signedTransaction = await signTransaction(ctx.wallet.privyId, orderResponse.transaction)
    if (!signedTransaction) {
      throw new Error('Failed to sign transaction')
    }

    console.log('Signed transaction', orderResponse.transaction, orderResponse.requestId)
    // Execute swap
    const executeResponse = await executeUltraOrder(
      signedTransaction,
      orderResponse.requestId
    )

    if (executeResponse.status !== 'Success') {
      throw new Error(executeResponse.error || 'Swap execution failed')
    }

    const outAmount = new BigNumber(orderResponse.outAmount).dividedBy(10 ** outputToken!.decimals)

    // Clear conversation
    ctx.session.currentConversation = undefined

    const message = MessageBuilder.create()
      .addSuccess('✅ Swap Executed Successfully!')
      .addEmptyLine()
      .addLine(`**From:** ${Formatter.formatTokenAmount(amount!)} ${inputToken!.symbol}`)
      .addLine(`**To:** ${Formatter.formatTokenAmount(outAmount.toString())} ${outputToken!.symbol}`)
      .addLine(`**Transaction:** ${executeResponse.signature}`)
      .addEmptyLine()
      .addLink('View on Solscan', `https://solscan.io/tx/${executeResponse.signature}`)
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 New Swap', 'trade:swap')
      .text('📊 Transactions', 'info:transactions').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('✅ Swap completed!')

    // Save to database after response
    try {
      if (!executeResponse.signature) {
        throw new Error('No signature received from swap execution')
      }

      const swapEvent = {
        id: executeResponse.signature, // Use transaction signature as ID
        userId: ctx.from!.id,
        walletAddress: ctx.wallet.address,
        inputMint: inputToken!.mint,
        outputMint: outputToken!.mint,
        inputAmount: amount!,
        outputAmount: outAmount.toString(),
        inputSymbol: inputToken!.symbol,
        outputSymbol: outputToken!.symbol,
        status: 'confirmed' as const,
        otherAmountThreshold: orderResponse.otherAmountThreshold,
        swapMode: orderResponse.swapMode,
        slippageBps: orderResponse.slippageBps,
        priceImpactPct: orderResponse.priceImpactPct,
        platformFeeAmount: orderResponse.platformFee?.amount,
        platformFeeBps: orderResponse.platformFee?.feeBps,
        routePlan: JSON.stringify(orderResponse.routePlan),
        requestId: orderResponse.requestId
      }

      await swapsRepository.create(swapEvent)
    } catch (dbError) {
      console.error('Failed to save swap event:', dbError)
    }
  } catch (error) {
    console.error('Error executing swap:', error)
    
    const message = MessageBuilder.create()
      .addError('❌ Swap Failed')
      .addEmptyLine()
      .addLine(`**Error:** ${error instanceof Error ? error.message : 'Unknown error'}`)
      .addEmptyLine()
      .addInfo('💡 Please try again or contact support if the issue persists.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'trade:swap')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('❌ Swap failed')
  }
}

async function cancelSwapConversation(ctx: BotContext): Promise<void> {
  ctx.session.currentConversation = undefined

  const message = MessageBuilder.create()
    .addInfo('ℹ️ Swap cancelled')
    .addEmptyLine()
    .addLine('You can start a new swap anytime from the trading menu.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('🔄 New Swap', 'trade:swap')
    .text('🏠 Main Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery('Swap cancelled')
}

export async function handleSwapTextInput(ctx: BotContext): Promise<void> {
  const conversation = ctx.session.currentConversation
  if (!conversation || conversation.type !== 'swap') return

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
      // Amount input
      await selectAmount(ctx, text)
    }
  } catch (error) {
    console.error('Error handling text input:', error)
    await ctx.reply('❌ Invalid input. Please try again.')
  }
}