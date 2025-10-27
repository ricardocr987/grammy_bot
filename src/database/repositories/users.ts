import { eq, and, sql } from 'drizzle-orm'
import { database } from '../index'
import { users, referralStats, type User, type NewUser, type ReferralStats, type NewReferralStats } from '../schema'

export class UsersRepository {
  async create(userData: NewUser): Promise<User> {
    const [user] = await database.insert(users).values(userData).returning()
    return user
  }

  async findById(id: number): Promise<User | null> {
    const [user] = await database.select().from(users).where(eq(users.id, id)).limit(1)
    return user || null
  }

  async findByWalletAddress(walletAddress: string): Promise<User | null> {
    const [user] = await database.select().from(users).where(eq(users.walletAddress, walletAddress)).limit(1)
    return user || null
  }

  async findByPrivyWalletId(privyWalletId: string): Promise<User | null> {
    const [user] = await database.select().from(users).where(eq(users.privyWalletId, privyWalletId)).limit(1)
    return user || null
  }

  async findByReferralCode(referralCode: string): Promise<User | null> {
    const [user] = await database.select().from(users).where(eq(users.referralCode, referralCode)).limit(1)
    return user || null
  }

  async update(id: number, userData: Partial<NewUser>): Promise<User | null> {
    const [user] = await database
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning()
    return user || null
  }

  async delete(id: number): Promise<boolean> {
    const result = await database.delete(users).where(eq(users.id, id))
    return result.length > 0
  }

  async getAll(): Promise<User[]> {
    return await database.select().from(users)
  }

  async getReferralStats(userId: number): Promise<ReferralStats | null> {
    const [stats] = await database.select().from(referralStats).where(eq(referralStats.userId, userId)).limit(1)
    return stats || null
  }

  async createReferralStats(statsData: NewReferralStats): Promise<ReferralStats> {
    const [stats] = await database.insert(referralStats).values(statsData).returning()
    return stats
  }

  async updateReferralStats(userId: number, statsData: Partial<NewReferralStats>): Promise<ReferralStats | null> {
    const [stats] = await database
      .update(referralStats)
      .set({ ...statsData, updatedAt: new Date() })
      .where(eq(referralStats.userId, userId))
      .returning()
    return stats || null
  }

  async incrementReferralCount(userId: number): Promise<void> {
    await database
      .update(referralStats)
      .set({
        totalReferrals: sql`${referralStats.totalReferrals} + 1`,
        activeReferrals: sql`${referralStats.activeReferrals} + 1`,
        updatedAt: new Date()
      })
      .where(eq(referralStats.userId, userId))
  }

  async addVolume(userId: number, volumeUsd: number): Promise<void> {
    await database
      .update(referralStats)
      .set({
        totalVolumeUsd: sql`${referralStats.totalVolumeUsd} + ${volumeUsd}`,
        updatedAt: new Date()
      })
      .where(eq(referralStats.userId, userId))
  }

  async getReferralsByUser(userId: number): Promise<User[]> {
    return await database.select().from(users).where(eq(users.referredBy, userId))
  }

  async generateUniqueReferralCode(): Promise<string> {
    const generateCode = () => `ref_${Math.random().toString(36).substring(2, 10).toUpperCase()}`
    
    let code: string
    let isUnique = false
    
    while (!isUnique) {
      code = generateCode()
      const existingUser = await this.findByReferralCode(code)
      if (!existingUser) {
        isUnique = true
      }
    }
    
    return code!
  }
}

export const usersRepository = new UsersRepository()