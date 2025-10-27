import { getUltraHoldings } from './jupiter/ultra'
import { getTokenBySymbolOrAddress } from './jupiter/tokens'
import { Formatter } from '../ui/formatters'

export interface TokenHolding {
  symbol: string
  mint: string
  name: string
  decimals: number
  balance: string
  uiAmount: number
  uiAmountString: string
}

export interface HoldingsData {
  solBalance: string
  solUiAmount: number
  tokenHoldings: TokenHolding[]
  totalTokens: number
}

/**
 * Reusable service for fetching and formatting user holdings
 */
export class HoldingsService {
  /**
   * Get formatted holdings data for a wallet address
   */
  static async getHoldingsData(walletAddress: string): Promise<HoldingsData> {
    try {
      const holdings = await getUltraHoldings(walletAddress)
      
      const solBalance = holdings.uiAmountString
      const solUiAmount = holdings.uiAmount
      const tokenHoldings: TokenHolding[] = []

      // Process other tokens
      if (holdings.tokens) {
        for (const [mint, accounts] of Object.entries(holdings.tokens)) {
          if (accounts.length > 0) {
            const account = accounts[0]
            const balance = parseFloat(account.uiAmountString)
            
            if (balance > 0) {
              try {
                const tokenInfo = await getTokenBySymbolOrAddress(mint)
                if (tokenInfo) {
                  tokenHoldings.push({
                    symbol: tokenInfo.symbol,
                    mint: tokenInfo.id,
                    name: tokenInfo.name,
                    decimals: tokenInfo.decimals,
                    balance: account.amount,
                    uiAmount: account.uiAmount,
                    uiAmountString: account.uiAmountString
                  })
                }
              } catch (error) {
                console.error(`Error getting token info for ${mint}:`, error)
                // Add with basic info if token metadata fails
                tokenHoldings.push({
                  symbol: 'Unknown',
                  mint: mint,
                  name: 'Unknown Token',
                  decimals: 9,
                  balance: account.amount,
                  uiAmount: account.uiAmount,
                  uiAmountString: account.uiAmountString
                })
              }
            }
          }
        }
      }

      return {
        solBalance,
        solUiAmount,
        tokenHoldings,
        totalTokens: tokenHoldings.length + (solUiAmount > 0 ? 1 : 0)
      }
    } catch (error) {
      console.error('Error fetching holdings data:', error)
      throw new Error('Failed to fetch holdings data')
    }
  }

  /**
   * Get holdings formatted for display in menus
   */
  static async getHoldingsForMenu(walletAddress: string): Promise<{
    message: string
    tokens: Array<{ symbol: string; mint: string; balance: string; displayText: string }>
  }> {
    const data = await this.getHoldingsData(walletAddress)
    
    const message = `**💼 Your Holdings**\n\n` +
      `**SOL:** ${Formatter.formatTokenAmount(data.solBalance)} SOL\n` +
      (data.tokenHoldings.length > 0 ? 
        data.tokenHoldings.map(token => 
          `**${token.symbol}:** ${Formatter.formatTokenAmount(token.uiAmountString)} ${token.symbol}`
        ).join('\n') : 
        'No other tokens found'
      )

    const tokens = [
      ...(data.solUiAmount > 0 ? [{
        symbol: 'SOL',
        mint: 'So11111111111111111111111111111111111111112',
        balance: data.solBalance,
        displayText: `SOL (${Formatter.formatTokenAmount(data.solBalance)})`
      }] : []),
      ...data.tokenHoldings.map(token => ({
        symbol: token.symbol,
        mint: token.mint,
        balance: token.uiAmountString,
        displayText: `${token.symbol} (${Formatter.formatTokenAmount(token.uiAmountString)})`
      }))
    ]

    return { message, tokens }
  }

  /**
   * Get specific token balance
   */
  static async getTokenBalance(walletAddress: string, mintAddress: string): Promise<string> {
    try {
      const holdings = await getUltraHoldings(walletAddress)
      
      if (mintAddress === 'So11111111111111111111111111111111111111112') {
        return holdings.uiAmountString
      }

      const tokenAccounts = holdings.tokens?.[mintAddress]
      if (tokenAccounts && tokenAccounts.length > 0) {
        return tokenAccounts[0].uiAmountString
      }

      return '0'
    } catch (error) {
      console.error('Error getting token balance:', error)
      return '0'
    }
  }

  /**
   * Check if user has sufficient balance for a swap
   */
  static async validateBalance(
    walletAddress: string, 
    mintAddress: string, 
    requiredAmount: string
  ): Promise<{ valid: boolean; currentBalance: string; error?: string }> {
    try {
      const currentBalance = await this.getTokenBalance(walletAddress, mintAddress)
      const balance = parseFloat(currentBalance)
      const required = parseFloat(requiredAmount)

      if (balance < required) {
        return {
          valid: false,
          currentBalance,
          error: `Insufficient balance. Required: ${requiredAmount}, Available: ${currentBalance}`
        }
      }

      return {
        valid: true,
        currentBalance
      }
    } catch (error) {
      console.error('Error validating balance:', error)
      return {
        valid: false,
        currentBalance: '0',
        error: 'Failed to validate balance'
      }
    }
  }

  /**
   * Get holdings summary for quick display
   */
  static async getHoldingsSummary(walletAddress: string): Promise<{
    totalTokens: number
    hasSol: boolean
    hasOtherTokens: boolean
    solBalance: string
    topTokens: Array<{ symbol: string; balance: string }>
  }> {
    try {
      const data = await this.getHoldingsData(walletAddress)
      
      return {
        totalTokens: data.totalTokens,
        hasSol: data.solUiAmount > 0,
        hasOtherTokens: data.tokenHoldings.length > 0,
        solBalance: data.solBalance,
        topTokens: data.tokenHoldings
          .slice(0, 3) // Top 3 tokens
          .map(token => ({
            symbol: token.symbol,
            balance: token.uiAmountString
          }))
      }
    } catch (error) {
      console.error('Error getting holdings summary:', error)
      return {
        totalTokens: 0,
        hasSol: false,
        hasOtherTokens: false,
        solBalance: '0',
        topTokens: []
      }
    }
  }
}
