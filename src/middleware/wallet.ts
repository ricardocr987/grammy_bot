import { BotContext } from '../types/grammy-context'
import { usersRepository } from '../database/repositories/users'
import { getOrCreateWallet } from '../services/privy'

export async function walletMiddleware(ctx: BotContext, next: () => Promise<void>) {
  if (!ctx.from?.id) {
    return next()
  }

  try {
    // Check if user exists in database
    let user = await usersRepository.findById(ctx.from.id)
    
    if (!user) {
      // Create new user with wallet
      const wallet = await getOrCreateWallet(ctx.from.id)
      
      // Generate unique referral code
      const referralCode = await usersRepository.generateUniqueReferralCode()
      
      // Create user in database
      user = await usersRepository.create({
        id: ctx.from.id,
        username: ctx.from.username || '',
        firstName: ctx.from.first_name,
        walletAddress: wallet.address,
        privyWalletId: wallet.id || '',
        referralCode
      })

      // Create referral stats
      await usersRepository.createReferralStats({
        userId: ctx.from.id,
        totalReferrals: 0,
        rewardsEarnedUsd: '0'
      })

      console.log(`✅ Created new user ${ctx.from.id} with wallet ${wallet.address}`)
    }

    // Add user and wallet info to context
    ctx.user = {
      id: user.id,
      username: user.username || undefined,
      firstName: user.firstName,
      lastName: undefined // Not stored in our schema
    }

    ctx.wallet = {
      address: user.walletAddress,
      privyId: user.privyWalletId || ''
    }

    ctx.referralCode = user.referralCode

    // Update session with user info
    if (ctx.session) {
      ctx.session.user = ctx.user
      ctx.session.wallet = ctx.wallet
      ctx.session.referralCode = user.referralCode
      ctx.session.lastActivity = new Date()
      
      // Initialize menu history if not present
      if (!ctx.session.menuHistory) {
        ctx.session.menuHistory = []
      }
    }

    await next()
  } catch (error) {
    console.error('Wallet middleware error:', error)
    
    // Send error message to user
    await ctx.reply(
      '❌ Failed to initialize your wallet. Please try again later or contact support if the issue persists.'
    )
  }
}

