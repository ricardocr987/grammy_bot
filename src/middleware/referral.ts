import { BotContext } from '../types/grammy-context'
import { usersRepository } from '../database/repositories/users'

export async function referralMiddleware(ctx: BotContext, next: () => Promise<void>) {
  if (!ctx.from?.id || !ctx.message || !('text' in ctx.message)) {
    return next()
  }

  try {
    const text = ctx.message.text
    if (!text) return next()
    
    // Check if message contains referral code (format: /start ref_XXXXX)
    const referralMatch = text.match(/\/start\s+(ref_[a-zA-Z0-9]+)/i)
    
    if (referralMatch) {
      const referralCode = referralMatch[1]
      
      // Find referrer
      const referrer = await usersRepository.findByReferralCode(referralCode)
      
      if (referrer && referrer.id !== ctx.from.id) {
        // Check if user already has a referrer
        const user = await usersRepository.findById(ctx.from.id)
        
        if (user && !user.referredBy) {
          // Update user with referrer
          await usersRepository.update(ctx.from.id, {
            referredBy: referrer.id
          })
          
          // Increment referrer's stats
          await usersRepository.incrementReferralCount(referrer.id)
          
          console.log(`✅ User ${ctx.from.id} referred by ${referrer.id} (${referralCode})`)
          
          // Store referral info in session for potential rewards
          if (ctx.session) {
            ctx.session.referralCode = referralCode
          }
        }
      }
    }

    await next()
  } catch (error) {
    console.error('Referral middleware error:', error)
    // Continue on error to avoid blocking users
    await next()
  }
}

export async function processReferralReward(
  userId: number,
  volumeUsd: number,
  referralCode?: string
): Promise<void> {
  try {
    if (!referralCode) return

    // Find referrer
    const referrer = await usersRepository.findByReferralCode(referralCode)
    if (!referrer) return

    // Add volume to referrer's stats
    await usersRepository.addVolume(referrer.id, volumeUsd)

    // Calculate reward (e.g., 1% of volume)
    const rewardUsd = volumeUsd * 0.01
    
    // Update referrer's rewards
    const stats = await usersRepository.getReferralStats(referrer.id)
    if (stats) {
      await usersRepository.updateReferralStats(referrer.id, {
        rewardsEarnedUsd: (parseFloat(stats.rewardsEarnedUsd) + rewardUsd).toString()
      })
    }

    console.log(`✅ Referral reward: ${rewardUsd} USD to user ${referrer.id} for volume ${volumeUsd} USD`)
  } catch (error) {
    console.error('Error processing referral reward:', error)
  }
}

