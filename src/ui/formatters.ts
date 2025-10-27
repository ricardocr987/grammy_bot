// Message formatters for consistent UI
export class Formatter {
  // Currency formatting
  static formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount)
  }

  // Number formatting
  static formatNumber(num: number, decimals: number = 2): string {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(num)
  }

  // Percentage formatting
  static formatPercentage(value: number, decimals: number = 2): string {
    return `${(value * 100).toFixed(decimals)}%`
  }

  // Token amount formatting
  static formatTokenAmount(amount: string | number, decimals: number = 8): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount
    return num.toFixed(decimals)
  }

  // Large number formatting (K, M, B)
  static formatLargeNumber(num: number): string {
    if (num >= 1e9) {
      return `${(num / 1e9).toFixed(1)}B`
    } else if (num >= 1e6) {
      return `${(num / 1e6).toFixed(1)}M`
    } else if (num >= 1e3) {
      return `${(num / 1e3).toFixed(1)}K`
    }
    return num.toString()
  }

  // Address formatting (show first 4 and last 4 chars)
  static formatAddress(address: string, length: number = 8): string {
    if (address.length <= length) return address
    return `${address.slice(0, length / 2)}...${address.slice(-length / 2)}`
  }

  // Date formatting
  static formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  // Relative time formatting
  static formatRelativeTime(date: Date): string {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffSeconds = Math.floor(diffMs / 1000)
    const diffMinutes = Math.floor(diffSeconds / 60)
    const diffHours = Math.floor(diffMinutes / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    } else if (diffMinutes > 0) {
      return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`
    } else {
      return 'Just now'
    }
  }

  // Status formatting
  static formatStatus(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': '⏳ Pending',
      'confirmed': '✅ Confirmed',
      'failed': '❌ Failed',
      'active': '🟢 Active',
      'paused': '⏸️ Paused',
      'completed': '✅ Completed',
      'cancelled': '❌ Cancelled',
      'open': '📊 Open',
      'filled': '✅ Filled',
      'expired': '⏰ Expired',
      'withdrawn': '💸 Withdrawn'
    }
    return statusMap[status] || status
  }

  // Frequency formatting
  static formatFrequency(frequency: string): string {
    const freqMap: Record<string, string> = {
      '5min': '⏰ 5 Minutes',
      'daily': '📅 Daily',
      'weekly': '📆 Weekly',
      'monthly': '🗓️ Monthly'
    }
    return freqMap[frequency] || frequency
  }

  // Side formatting
  static formatSide(side: string): string {
    const sideMap: Record<string, string> = {
      'buy': '📈 Buy',
      'sell': '📉 Sell'
    }
    return sideMap[side] || side
  }
}

// Message builders
export class MessageBuilder {
  private text: string = ''

  addTitle(title: string): MessageBuilder {
    this.text += `**${title}**\n\n`
    return this
  }

  addDescription(description: string): MessageBuilder {
    this.text += `${description}\n\n`
    return this
  }

  addSection(title: string, content: string): MessageBuilder {
    this.text += `**${title}**\n${content}\n\n`
    return this
  }

  addLine(line: string): MessageBuilder {
    this.text += `${line}\n`
    return this
  }

  addEmptyLine(): MessageBuilder {
    this.text += '\n'
    return this
  }

  addSeparator(): MessageBuilder {
    this.text += '—\n'
    return this
  }

  addInfo(info: string): MessageBuilder {
    this.text += `ℹ️ ${info}\n`
    return this
  }

  addWarning(warning: string): MessageBuilder {
    this.text += `⚠️ ${warning}\n`
    return this
  }

  addError(error: string): MessageBuilder {
    this.text += `❌ ${error}\n`
    return this
  }

  addSuccess(success: string): MessageBuilder {
    this.text += `✅ ${success}\n`
    return this
  }

  addCode(code: string): MessageBuilder {
    this.text += `\`${code}\`\n`
    return this
  }

  addLink(text: string, url: string): MessageBuilder {
    this.text += `[${text}](${url})\n`
    return this
  }

  build(): string {
    return this.text.trim()
  }

  static create(): MessageBuilder {
    return new MessageBuilder()
  }
}

// Specific message formatters
export class SwapMessageFormatter {
  static formatSwapSummary(data: {
    inputToken: string
    outputToken: string
    inputAmount: string
    outputAmount: string
    priceImpact?: number
    fee?: number
  }): string {
    const builder = MessageBuilder.create()
      .addTitle('🔄 Swap Summary')
      .addLine(`**From:** ${data.inputAmount} ${data.inputToken}`)
      .addLine(`**To:** ${data.outputAmount} ${data.outputToken}`)
    
    if (data.priceImpact) {
      builder.addLine(`**Price Impact:** ${Formatter.formatPercentage(data.priceImpact)}`)
    }
    
    if (data.fee) {
      builder.addLine(`**Fee:** ${Formatter.formatCurrency(data.fee)}`)
    }
    
    return builder.build()
  }

  static formatSwapResult(data: {
    success: boolean
    txSignature?: string
    inputToken: string
    outputToken: string
    inputAmount: string
    outputAmount: string
  }): string {
    const builder = MessageBuilder.create()
    
    if (data.success) {
      builder.addSuccess('Swap completed successfully!')
        .addLine(`**From:** ${data.inputAmount} ${data.inputToken}`)
        .addLine(`**To:** ${data.outputAmount} ${data.outputToken}`)
      
      if (data.txSignature) {
        builder.addLink('View Transaction', `https://solscan.io/tx/${data.txSignature}`)
      }
    } else {
      builder.addError('Swap failed')
        .addLine('Please try again or contact support if the issue persists.')
    }
    
    return builder.build()
  }
}

export class DcaMessageFormatter {
  static formatDcaSummary(data: {
    inputToken: string
    outputToken: string
    amount: string
    frequency: string
    totalCycles: number
  }): string {
    return MessageBuilder.create()
      .addTitle('💰 DCA Strategy Summary')
      .addLine(`**Input Token:** ${data.inputToken}`)
      .addLine(`**Output Token:** ${data.outputToken}`)
      .addLine(`**Amount per cycle:** ${data.amount} ${data.inputToken}`)
      .addLine(`**Frequency:** ${Formatter.formatFrequency(data.frequency)}`)
      .addLine(`**Total cycles:** ${data.totalCycles}`)
      .build()
  }

  static formatDcaResult(data: {
    success: boolean
    strategyId?: string
    message: string
  }): string {
    const builder = MessageBuilder.create()
    
    if (data.success) {
      builder.addSuccess(data.message)
      if (data.strategyId) {
        builder.addLine(`**Strategy ID:** \`${data.strategyId}\``)
      }
    } else {
      builder.addError(data.message)
    }
    
    return builder.build()
  }
}

export class LimitOrderMessageFormatter {
  static formatLimitOrderSummary(data: {
    inputToken: string
    outputToken: string
    inputAmount: string
    triggerPrice: string
    side: string
  }): string {
    return MessageBuilder.create()
      .addTitle('📊 Limit Order Summary')
      .addLine(`**Token Pair:** ${data.inputToken}/${data.outputToken}`)
      .addLine(`**Amount:** ${data.inputAmount} ${data.inputToken}`)
      .addLine(`**Trigger Price:** ${data.triggerPrice}`)
      .addLine(`**Side:** ${Formatter.formatSide(data.side)}`)
      .build()
  }
}

export class LendingMessageFormatter {
  static formatLendingSummary(data: {
    token: string
    amount: string
    apr: number
    protocol: string
    action: string
  }): string {
    return MessageBuilder.create()
      .addTitle('🏦 Lending Summary')
      .addLine(`**Token:** ${data.token}`)
      .addLine(`**Amount:** ${data.amount} ${data.token}`)
      .addLine(`**APR:** ${Formatter.formatPercentage(data.apr)}`)
      .addLine(`**Protocol:** ${data.protocol}`)
      .addLine(`**Action:** ${data.action}`)
      .build()
  }
}

export class HoldingsMessageFormatter {
  static formatHoldings(data: Array<{
    symbol: string
    amount: string
    usdValue: number
    change24h?: number
  }>): string {
    const builder = MessageBuilder.create()
      .addTitle('💼 Your Holdings')
      .addEmptyLine()
    
    data.forEach(holding => {
      const changeText = holding.change24h 
        ? ` (${holding.change24h > 0 ? '+' : ''}${Formatter.formatPercentage(holding.change24h)})`
        : ''
      
      builder.addLine(`**${holding.symbol}**`)
        .addLine(`Amount: ${holding.amount}`)
        .addLine(`Value: ${Formatter.formatCurrency(holding.usdValue)}${changeText}`)
        .addEmptyLine()
    })
    
    const totalValue = data.reduce((sum, holding) => sum + holding.usdValue, 0)
    builder.addSeparator()
      .addLine(`**Total Value:** ${Formatter.formatCurrency(totalValue)}`)
    
    return builder.build()
  }
}

