import { eq, and, desc, gte, lte } from 'drizzle-orm'
import { database } from '../index'
import { swapEvents, type SwapEvent, type NewSwapEvent } from '../schema'
import { sql } from 'drizzle-orm'

export class SwapsRepository {
  async create(swapData: NewSwapEvent): Promise<SwapEvent> {
    const [swap] = await database.insert(swapEvents).values(swapData).returning()
    return swap
  }

  async findById(id: string): Promise<SwapEvent | null> {
    const [swap] = await database.select().from(swapEvents).where(eq(swapEvents.id, id)).limit(1)
    return swap || null
  }

  async findByUserId(userId: number, limit = 50, offset = 0): Promise<SwapEvent[]> {
    return await database
      .select()
      .from(swapEvents)
      .where(eq(swapEvents.userId, userId))
      .orderBy(desc(swapEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findByUserIdAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit = 50,
    offset = 0
  ): Promise<SwapEvent[]> {
    return await database
      .select()
      .from(swapEvents)
      .where(
        and(
          eq(swapEvents.userId, userId),
          gte(swapEvents.createdAt, startDate),
          lte(swapEvents.createdAt, endDate)
        )
      )
      .orderBy(desc(swapEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findByStatus(status: 'pending' | 'confirmed' | 'failed'): Promise<SwapEvent[]> {
    return await database
      .select()
      .from(swapEvents)
      .where(eq(swapEvents.status, status))
      .orderBy(desc(swapEvents.createdAt))
  }

  async updateStatus(id: string, status: 'pending' | 'confirmed' | 'failed', errorMessage?: string): Promise<SwapEvent | null> {
    const [swap] = await database
      .update(swapEvents)
      .set({
        status,
        errorMessage: errorMessage || null
      })
      .where(eq(swapEvents.id, id))
      .returning()
    return swap || null
  }

  async updateStatusById(
    id: string,
    status: 'pending' | 'confirmed' | 'failed',
    errorMessage?: string
  ): Promise<SwapEvent | null> {
    const [swap] = await database
      .update(swapEvents)
      .set({
        status,
        errorMessage: errorMessage || null
      })
      .where(eq(swapEvents.id, id))
      .returning()
    return swap || null
  }

  async getTotalVolumeByUser(userId: number): Promise<{ totalVolumeUsd: number }> {
    // Note: Price calculation now handled via Jupiter API + Redis
    // This method returns 0 as we no longer store token prices in database
    return { totalVolumeUsd: 0 }
  }

  async getSwapStatsByUser(userId: number): Promise<{
    totalSwaps: number
    successfulSwaps: number
    failedSwaps: number
    totalVolumeUsd: number
  }> {
    const [result] = await database
      .select({
        totalSwaps: sql<number>`COUNT(*)`,
        successfulSwaps: sql<number>`COUNT(CASE WHEN ${swapEvents.status} = 'confirmed' THEN 1 END)`,
        failedSwaps: sql<number>`COUNT(CASE WHEN ${swapEvents.status} = 'failed' THEN 1 END)`,
        totalVolumeUsd: sql<number>`0` // Price calculation now handled via Jupiter API + Redis
      })
      .from(swapEvents)
      .where(eq(swapEvents.userId, userId))
      .groupBy(swapEvents.userId)
    
    return result || {
      totalSwaps: 0,
      successfulSwaps: 0,
      failedSwaps: 0,
      totalVolumeUsd: 0
    }
  }

  async getRecentSwaps(limit = 10): Promise<SwapEvent[]> {
    return await database
      .select()
      .from(swapEvents)
      .where(eq(swapEvents.status, 'confirmed'))
      .orderBy(desc(swapEvents.createdAt))
      .limit(limit)
  }
}

export const swapsRepository = new SwapsRepository()

