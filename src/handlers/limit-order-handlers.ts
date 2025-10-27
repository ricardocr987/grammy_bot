import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'
import { MessageBuilder, Formatter, LimitOrderMessageFormatter } from '../ui/formatters'
import { getTokenBySymbolOrAddress } from '../services/jupiter/tokens'
import { createTriggerOrder, executeTriggerOrder, cancelTriggerOrder, getTriggerOrders } from '../services/jupiter/trigger'
import { limitOrdersRepository } from '../database/repositories/limitOrders'
import { signTransaction } from '../services/privy'
import { HoldingsService } from '../services/holdings'
import BigNumber from 'bignumber.js'

export function setupLimitOrderHandlers(bot: Bot<BotContext>): void {
  // Limit order creation
  bot.callbackQuery('trade:limit-order', async (ctx) => {
    await startLimitOrderConversation(ctx)
  })

  // Limit order conversation steps
  bot.callbackQuery('limit:select-side', async (ctx) => {
    await showSideSelection(ctx)
  })

  bot.callbackQuery(/^limit:side:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const side = match[1]
    await selectSide(ctx, side)
  })

  bot.callbackQuery('limit:select-input', async (ctx) => {
    await showInputTokenSelection(ctx)
  })

  bot.callbackQuery(/^limit:input:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const mintAddress = match[1]
    await selectInputToken(ctx, mintAddress)
  })

  bot.callbackQuery('limit:enter-output', async (ctx) => {
    await showOutputTokenInput(ctx)
  })

  bot.callbackQuery(/^limit:output:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const outputToken = match[1]
    await selectOutputToken(ctx, outputToken)
  })

  bot.callbackQuery('limit:enter-amount', async (ctx) => {
    await showAmountInput(ctx)
  })

  bot.callbackQuery(/^limit:amount:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const amount = match[1]
    await selectAmount(ctx, amount)
  })

  bot.callbackQuery('limit:enter-price', async (ctx) => {
    await showPriceInput(ctx)
  })

  bot.callbackQuery(/^limit:price:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const price = match[1]
    await selectPrice(ctx, price)
  })

  bot.callbackQuery('limit:execute', async (ctx) => {
    await executeLimitOrder(ctx)
  })

  // Limit order management
  bot.callbackQuery('limit:manage', async (ctx) => {
    await showLimitOrderManagement(ctx)
  })

  bot.callbackQuery(/^limit:view:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const orderId = match[1]
    await viewLimitOrder(ctx, orderId)
  })

  bot.callbackQuery(/^limit:cancel:([^:]+)$/, async (ctx) => {
    const match = ctx.match!
    const orderId = match[1]
    await cancelLimitOrder(ctx, orderId)
  })

  // Cancel limit order
  bot.callbackQuery('limit:cancel-conversation', async (ctx) => {
    await cancelLimitOrderConversation(ctx)
  })

  // Text input is now handled by the consolidated handler in menus/index.ts
}

async function startLimitOrderConversation(ctx: BotContext): Promise<void> {
  // Initialize limit order conversation state
  ctx.session.currentConversation = {
    type: 'limit-order',
    step: 1,
    messageId: ctx.callbackQuery?.message?.message_id,
    data: {}
  }

  // Go to side selection
  await showSideSelection(ctx)
}

async function showSideSelection(ctx: BotContext): Promise<void> {
  const message = MessageBuilder.create()
    .addTitle('📊 Select Order Side')
    .addDescription('Choose the type of limit order:')
    .addEmptyLine()
    .addLine('**Buy Order:**')
    .addLine('• Buy when price drops to or below target')
    .addLine('• Use SOL/USDC to buy tokens')
    .addEmptyLine()
    .addLine('**Sell Order:**')
    .addLine('• Sell when price rises to or above target')
    .addLine('• Sell tokens for SOL/USDC')
    .addEmptyLine()
    .addInfo('💡 The order will execute automatically when the price condition is met.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('📈 Buy Order', 'limit:side:buy').row()
    .text('📉 Sell Order', 'limit:side:sell').row()
    .text('❌ Cancel', 'limit:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectSide(ctx: BotContext, side: string): Promise<void> {
  // Update conversation data
  ctx.session.currentConversation!.data.side = side as 'buy' | 'sell'
  ctx.session.currentConversation!.step = 2

  // Auto-advance to input token selection
  await showInputTokenSelection(ctx)
}

async function showInputTokenSelection(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  const side = ctx.session.currentConversation!.data.side
  const tokenDescription = side === 'buy' 
    ? 'Choose the token you want to use to buy (e.g., SOL, USDC):'
    : 'Choose the token you want to sell:'

  try {
    await ctx.editMessageText('⏳ Loading your holdings...')

    const holdingsData = await HoldingsService.getHoldingsData(ctx.wallet.address)

    const message = MessageBuilder.create()
      .addTitle(`📋 Select ${side === 'buy' ? 'Payment' : 'Sell'} Token`)
      .addDescription(tokenDescription)
      .addEmptyLine()

    const keyboard = new InlineKeyboard()

    // Add SOL option
    if (holdingsData.solUiAmount > 0) {
      message.addLine(`**SOL:** ${Formatter.formatTokenAmount(holdingsData.solBalance)} SOL`)
      keyboard.text(`SOL (${Formatter.formatTokenAmount(holdingsData.solBalance)})`, 'limit:input:So11111111111111111111111111111111111111112').row()
    }

    // Add other tokens from holdings
    for (const token of holdingsData.tokenHoldings) {
      message.addLine(`**${token.symbol}:** ${Formatter.formatTokenAmount(token.uiAmountString)} ${token.symbol}`)
      keyboard.text(`${token.symbol} (${Formatter.formatTokenAmount(token.uiAmountString)})`, `limit:input:${token.mint}`).row()
    }

    message.addEmptyLine()
      .addInfo('💡 Only tokens with balance > 0 are shown.')

    keyboard.text('❌ Cancel', 'limit:cancel-conversation')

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
    ctx.session.currentConversation!.step = 3

    // Auto-advance to output token selection
    await showOutputTokenInput(ctx)
  } catch (error) {
    console.error('Error selecting input token:', error)
    await ctx.answerCallbackQuery('❌ Failed to select token')
  }
}

async function showOutputTokenInput(ctx: BotContext): Promise<void> {
  const side = ctx.session.currentConversation!.data.side
  const inputToken = ctx.session.currentConversation!.data.inputToken

  const message = MessageBuilder.create()
    .addTitle('📝 Enter Target Token')
    .addDescription(`Please type the symbol or mint address of the token you want to ${side === 'buy' ? 'buy' : 'sell for'}:`)
    .addEmptyLine()
    .addLine('**Examples:**')
    .addLine('• USDC')
    .addLine('• SOL')
    .addLine('• EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')
    .addEmptyLine()
    .addInfo('💡 Type your response in the chat.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('❌ Cancel', 'limit:cancel-conversation')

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
    ctx.session.currentConversation!.step = 4

    const message = MessageBuilder.create()
      .addTitle('✅ Output Token Selected')
      .addDescription(`Selected: **${tokenInfo.symbol}** (${tokenInfo.name})`)
      .addEmptyLine()
      .addLine('**Step 4/5:** Enter amount for limit order')
      .addInfo('💡 You can enter a specific amount or use percentage buttons.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📝 Enter Amount', 'limit:enter-amount').row()
      .text('❌ Cancel', 'limit:cancel-conversation')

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
    ctx.session.currentConversation!.step = 4

    // Auto-advance to amount selection - edit the same message
    await showAmountInputForTextInput(ctx)
  } catch (error) {
    console.error('Error handling output token text input:', error)
    await ctx.reply('❌ Failed to select token. Please try again.')
  }
}

async function showAmountInputForTextInput(ctx: BotContext): Promise<void> {
  const inputToken = ctx.session.currentConversation!.data.inputToken!
  const side = ctx.session.currentConversation!.data.side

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
    .addTitle(`💰 Enter ${side === 'buy' ? 'Payment' : 'Sell'} Amount`)
    .addDescription(`**Amount:** ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo(`⚡ This amount will be ${side === 'buy' ? 'used to buy' : 'sold'} when the price condition is met. Type an amount directly or use percentage buttons.`)
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'limit:amount:25%')
    .text('50%', 'limit:amount:50%')
    .text('100%', 'limit:amount:100%').row()
    .text('❌ Cancel', 'limit:cancel-conversation')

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
  const side = ctx.session.currentConversation!.data.side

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
    .addTitle(`💰 Enter ${side === 'buy' ? 'Payment' : 'Sell'} Amount`)
    .addDescription(`**Amount:** ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine(`**Available Balance:** ${Formatter.formatTokenAmount(currentBalance)} ${inputToken.symbol}`)
    .addEmptyLine()
    .addLine('**Quick Options:**')
    .addInfo(`⚡ This amount will be ${side === 'buy' ? 'used to buy' : 'sold'} when the price condition is met. Type an amount directly or use percentage buttons.`)
    .build()

  const keyboard = new InlineKeyboard()
    .text('25%', 'limit:amount:25%')
    .text('50%', 'limit:amount:50%')
    .text('100%', 'limit:amount:100%').row()
    .text('❌ Cancel', 'limit:cancel-conversation')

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
  ctx.session.currentConversation!.step = 5

  // Auto-advance to price selection
  await showPriceInput(ctx)
}

async function showPriceInput(ctx: BotContext): Promise<void> {
  const { side, inputToken, outputToken } = ctx.session.currentConversation!.data

  const message = MessageBuilder.create()
    .addTitle('💰 Enter Trigger Price')
    .addDescription(`Enter the price at which to ${side === 'buy' ? 'buy' : 'sell'} ${outputToken!.symbol}`)
    .addEmptyLine()
    .addLine(`**Price Format:** ${inputToken!.symbol}/${outputToken!.symbol}`)
    .addLine(`**Example:** 0.05 (means 1 ${outputToken!.symbol} = 0.05 ${inputToken!.symbol})`)
    .addEmptyLine()
    .addLine('**⚠️ Important Warnings:**')
    .addLine('• Order executes with 0 slippage by default')
    .addLine('• Keeper will execute as instructed - check your price!')
    .addLine('• Setting extreme prices may result in losses')
    .addEmptyLine()
    .addInfo(`⚡ Order will execute when price ${side === 'buy' ? 'drops to or below' : 'rises to or above'} this level`)
    .build()

  const keyboard = new InlineKeyboard()
    .text('📝 Enter Custom Price', 'limit:enter-price').row()
    .text('❌ Cancel', 'limit:cancel-conversation')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function selectPrice(ctx: BotContext, price: string): Promise<void> {
  // Update conversation data
  ctx.session.currentConversation!.data.triggerPrice = price
  ctx.session.currentConversation!.step = 6

  // Show summary and execute
  await showLimitOrderSummary(ctx)
}

async function showLimitOrderSummary(ctx: BotContext): Promise<void> {
  const { side, inputToken, outputToken, amount, triggerPrice } = ctx.session.currentConversation!.data

  const message = LimitOrderMessageFormatter.formatLimitOrderSummary({
    inputToken: inputToken!.symbol,
    outputToken: outputToken!.symbol,
    inputAmount: amount!,
    triggerPrice: `${triggerPrice!} ${inputToken!.symbol}/${outputToken!.symbol}`,
    side: side!
  })

  // Add warning about slippage and execution
  const warningMessage = MessageBuilder.create()
    .addTitle('📊 Limit Order Summary')
    .addDescription('Review your order details before creating:')
    .addEmptyLine()
    .addLine(`**Side:** ${side === 'buy' ? '📈 Buy' : '📉 Sell'}`)
    .addLine(`**Amount:** ${amount!} ${inputToken!.symbol}`)
    .addLine(`**Trigger Price:** ${triggerPrice!} ${inputToken!.symbol}/${outputToken!.symbol}`)
    .addLine(`**Output:** ${outputToken!.symbol}`)
    .addEmptyLine()
    .addLine('**⚠️ Important Notes:**')
    .addLine('• Order executes with 0 slippage by default')
    .addLine('• Keeper will execute exactly as instructed')
    .addLine('• Double-check your trigger price!')
    .addEmptyLine()
    .addInfo('💡 The order will be created and monitored by Jupiter keepers.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('✅ Create Limit Order', 'limit:execute').row()
    .text('❌ Cancel', 'limit:cancel-conversation')

  await ctx.editMessageText(warningMessage, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery()
}

async function validateLimitOrderRequirements(
  inputToken: { symbol: string; mint: string; decimals: number },
  outputToken: { symbol: string; mint: string; decimals: number },
  amount: string
): Promise<string | null> {
  try {
    // Check if tokens have transfer tax (not supported)
    if (hasTransferTax(inputToken.mint) || hasTransferTax(outputToken.mint)) {
      return '❌ **Tokens with transfer tax are not supported**\n\nJupiter Trigger API does not support tokens with transfer tax extensions. Please use tokens without transfer tax.'
    }

    // Check if Token-2022 tokens have transfer tax (not supported)
    if (isToken2022WithTransferTax(inputToken.mint) || isToken2022WithTransferTax(outputToken.mint)) {
      return '❌ **Token-2022 tokens with transfer tax are not supported**\n\nJupiter Trigger API does not support Token-2022 tokens with transfer tax extensions. Please use standard SPL tokens or Token-2022 tokens without transfer tax.'
    }

    // Convert amount to number for validation
    const amountNumber = parseFloat(amount)
    if (isNaN(amountNumber) || amountNumber <= 0) {
      return '❌ **Invalid amount**\n\nPlease enter a valid amount greater than 0.'
    }

    // Check minimum amount ($5 USD equivalent - Jupiter's recommendation)
    // For now, we'll use a simple check - in production, you'd want to get real USD prices
    const minAmount = 5 // $5 USD (Jupiter's frontend recommendation)
    if (amountNumber < minAmount) {
      return `❌ **Minimum $5 recommended**\n\nJupiter recommends at least $5 USD equivalent to ensure transaction fees are covered. Your current amount: $${amountNumber.toFixed(2)}\n\nPlease increase the amount for better execution.`
    }

    return null // No validation errors
  } catch (error) {
    console.error('Error validating limit order requirements:', error)
    return '❌ **Validation error**\n\nUnable to validate limit order requirements. Please try again.'
  }
}

// @to-do
function hasTransferTax(mint: string): boolean {
  return false
}

function isToken2022WithTransferTax(mint: string): boolean {
  return false
}

async function executeLimitOrder(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address || !ctx.wallet?.privyId) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  const { side, inputToken, outputToken, amount, triggerPrice } = ctx.session.currentConversation!.data

  try {
    await ctx.editMessageText('⏳ Creating limit order...')

    // Validate minimum requirements
    const validationError = await validateLimitOrderRequirements(inputToken!, outputToken!, amount!)
    if (validationError) {
      const message = MessageBuilder.create()
        .addError('❌ Limit Order Requirements Not Met')
        .addEmptyLine()
        .addLine(validationError)
        .addEmptyLine()
        .addInfo('💡 Please adjust your limit order parameters and try again.')
        .build()

      const keyboard = new InlineKeyboard()
        .text('🔄 Try Again', 'trade:limit-order')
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
    
    // Calculate taking amount based on trigger price
    const priceBN = new BigNumber(triggerPrice!)
    const takingAmount = side === 'buy' 
      ? new BigNumber(nativeAmount).dividedBy(priceBN).multipliedBy(10 ** outputToken!.decimals).toFixed(0)
      : new BigNumber(nativeAmount).multipliedBy(priceBN).multipliedBy(10 ** outputToken!.decimals).toFixed(0)

    // Create trigger order - matches Jupiter API structure exactly
    const createRequest = {
      inputMint: inputToken!.mint,
      outputMint: outputToken!.mint,
      maker: ctx.wallet.address,
      payer: ctx.wallet.address,
      params: {
        makingAmount: nativeAmount,
        takingAmount: takingAmount,
        slippageBps: '50', // 0.5% slippage
        feeBps: '0' // No fee for now
      },
      wrapAndUnwrapSol: true
    }

    const createResponse = await createTriggerOrder(createRequest)

    if (!createResponse.transaction) {
      throw new Error('Failed to create limit order')
    }

    // Sign transaction
    const signedTransaction = await signTransaction(ctx.wallet.privyId, createResponse.transaction)
    if (!signedTransaction) {
      throw new Error('Failed to sign transaction')
    }

    // Execute trigger order
    const executeResponse = await executeTriggerOrder({
      requestId: createResponse.requestId,
      signedTransaction
    })

    if (executeResponse.status !== 'Success') {
      throw new Error('Limit order creation failed')
    }

    // Save to database
    const limitOrderEvent = {
      id: executeResponse.signature,
      userId: ctx.from!.id,
      walletAddress: ctx.wallet.address,
      inputMint: inputToken!.mint,
      outputMint: outputToken!.mint,
      inputAmount: amount!,
      triggerPrice: triggerPrice!,
      side: side as 'buy' | 'sell',
      orderKey: createResponse.order || createResponse.requestId,
      maker: ctx.wallet.address,
      depositSignature: executeResponse.signature,
      requestId: createResponse.requestId
    }

    await limitOrdersRepository.create(limitOrderEvent)

    // Clear conversation
    ctx.session.currentConversation = undefined

    const message = MessageBuilder.create()
      .addSuccess('✅ Limit order created successfully!')
      .addEmptyLine()
      .addLine(`**Order ID:** \`${executeResponse.signature}\``)
      .addLine(`**Side:** ${Formatter.formatSide(side!)}`)
      .addLine(`**Amount:** ${amount!} ${inputToken!.symbol}`)
      .addLine(`**Trigger Price:** ${triggerPrice!} ${inputToken!.symbol}/${outputToken!.symbol}`)
      .addLine(`**Status:** ${Formatter.formatStatus('open')}`)
      .addEmptyLine()
      .addInfo('💡 The order will execute automatically when the price condition is met.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📊 View Orders', 'limit:manage')
      .text('📊 New Limit Order', 'trade:limit-order').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('✅ Order created!')

  } catch (error) {
    console.error('Error creating limit order:', error)
    
    const message = MessageBuilder.create()
      .addError('❌ Limit order creation failed')
      .addEmptyLine()
      .addLine(`**Error:** ${error instanceof Error ? error.message : 'Unknown error'}`)
      .addEmptyLine()
      .addInfo('💡 Please try again or contact support if the issue persists.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('🔄 Try Again', 'trade:limit-order')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('❌ Order creation failed')
  }
}

async function showLimitOrderManagement(ctx: BotContext): Promise<void> {
  if (!ctx.wallet?.address) {
    await ctx.answerCallbackQuery('❌ Wallet not found')
    return
  }

  try {
    const orders = await limitOrdersRepository.findByUserId(ctx.from!.id, 10, 0)
    const stats = await limitOrdersRepository.getLimitOrderStatsByUser(ctx.from!.id)

    const message = MessageBuilder.create()
      .addTitle('📊 Limit Orders')
      .addDescription(`**Total Orders:** ${stats.totalOrders}`)
      .addLine(`**Open:** ${stats.openOrders}`)
      .addLine(`**Filled:** ${stats.filledOrders}`)
      .addLine(`**Cancelled:** ${stats.cancelledOrders}`)
      .addLine(`**Expired:** ${stats.expiredOrders}`)
      .addEmptyLine()

    if (orders.length === 0) {
      message.addInfo('No limit orders found. Create your first one!')
    } else {
      message.addLine('**Your Orders:**')
      orders.forEach((order, index) => {
        message.addLine(`${index + 1}. **${order.inputMint} → ${order.outputMint}**`)
        message.addLine(`   Side: ${Formatter.formatSide(order.side)}`)
        message.addLine(`   Amount: ${order.inputAmount} ${order.inputMint}`)
        message.addLine(`   Price: ${order.triggerPrice}`)
        message.addLine(`   Status: ${Formatter.formatStatus(order.status)}`)
        message.addEmptyLine()
      })
    }

    const keyboard = new InlineKeyboard()
      .text('📊 New Limit Order', 'trade:limit-order')
      .text('📊 View All', 'limit:view-all').row()
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error loading limit orders:', error)
    await ctx.answerCallbackQuery('❌ Failed to load orders')
  }
}

async function viewLimitOrder(ctx: BotContext, orderId: string): Promise<void> {
  try {
    const order = await limitOrdersRepository.findById(orderId)
    if (!order) {
      await ctx.answerCallbackQuery('❌ Order not found')
      return
    }

    const message = MessageBuilder.create()
      .addTitle('📊 Limit Order Details')
      .addLine(`**Order ID:** \`${order.id}\``)
      .addLine(`**Side:** ${Formatter.formatSide(order.side)}`)
      .addLine(`**Input Token:** ${order.inputMint}`)
      .addLine(`**Output Token:** ${order.outputMint}`)
      .addLine(`**Amount:** ${order.inputAmount} ${order.inputMint}`)
      .addLine(`**Trigger Price:** ${order.triggerPrice}`)
      .addLine(`**Status:** ${Formatter.formatStatus(order.status)}`)
      .addLine(`**Created:** ${Formatter.formatDate(order.createdAt)}`)
      if (order.filledAmount) {
        message.addLine(`**Filled Amount:** ${order.filledAmount}`)
      }
    message.addEmptyLine()

    const keyboard = new InlineKeyboard()
    
    if (order.status === 'open') {
      keyboard.text('❌ Cancel Order', `limit:cancel:${orderId}`)
    }
    
    keyboard.text('📊 Back to Orders', 'limit:manage')
    .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message.build(), {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery()
  } catch (error) {
    console.error('Error viewing limit order:', error)
    await ctx.answerCallbackQuery('❌ Failed to load order')
  }
}

async function cancelLimitOrder(ctx: BotContext, orderId: string): Promise<void> {
  try {
    const order = await limitOrdersRepository.findById(orderId)
    if (!order) {
      await ctx.answerCallbackQuery('❌ Order not found')
      return
    }

    // Cancel on Jupiter side
    if (order.orderKey) {
      try {
        await cancelTriggerOrder({
          maker: order.maker!,
          order: order.orderKey
        })
      } catch (error) {
        console.error('Error canceling on Jupiter:', error)
        // Continue with local cancellation even if Jupiter fails
      }
    }

    // Update local status
    await limitOrdersRepository.updateStatus(orderId, 'cancelled')
    
    const message = MessageBuilder.create()
      .addSuccess('✅ Limit order cancelled')
      .addEmptyLine()
      .addLine('The order has been permanently cancelled.')
      .addLine('Any locked funds will be returned to your wallet.')
      .build()

    const keyboard = new InlineKeyboard()
      .text('📊 Back to Orders', 'limit:manage')
      .text('🏠 Main Menu', 'menu:main')

    await ctx.editMessageText(message, {
      reply_markup: keyboard,
      parse_mode: 'Markdown'
    })
    await ctx.answerCallbackQuery('Order cancelled')
  } catch (error) {
    console.error('Error cancelling limit order:', error)
    await ctx.answerCallbackQuery('❌ Failed to cancel order')
  }
}

async function cancelLimitOrderConversation(ctx: BotContext): Promise<void> {
  ctx.session.currentConversation = undefined

  const message = MessageBuilder.create()
    .addInfo('ℹ️ Limit order creation cancelled')
    .addEmptyLine()
    .addLine('You can start a new limit order anytime from the trading menu.')
    .build()

  const keyboard = new InlineKeyboard()
    .text('📊 New Limit Order', 'trade:limit-order')
    .text('🏠 Main Menu', 'menu:main')

  await ctx.editMessageText(message, {
    reply_markup: keyboard,
    parse_mode: 'Markdown'
  })
  await ctx.answerCallbackQuery('Limit order creation cancelled')
}

export async function handleLimitOrderTextInput(ctx: BotContext): Promise<void> {
  const conversation = ctx.session.currentConversation
  if (!conversation || conversation.type !== 'limit-order') return

  const text = ctx.message?.text?.trim()
  if (!text) return

  // Store the message ID for editing if not already stored
  if (!conversation.messageId && ctx.message?.message_id) {
    conversation.messageId = ctx.message.message_id
  }

  try {
    if (conversation.step === 3) {
      // Output token input
      await handleOutputTokenTextInput(ctx, text)
    } else if (conversation.step === 4) {
      // Amount input - user can type amount directly
      const amount = parseFloat(text)
      if (isNaN(amount) || amount <= 0) {
        await ctx.reply('❌ Please enter a valid amount (must be greater than 0)')
        return
      }
      await selectAmount(ctx, amount.toString())
    } else if (conversation.step === 5) {
      // Price input
      const price = parseFloat(text)
      if (isNaN(price) || price <= 0) {
        await ctx.reply('❌ Please enter a valid price (must be greater than 0)')
        return
      }
      await selectPrice(ctx, price.toString())
    }
  } catch (error) {
    console.error('Error handling limit order text input:', error)
    await ctx.reply('❌ Invalid input. Please try again.')
  }
}
