import { eq, and, desc, gte, lte } from 'drizzle-orm'
import { database } from '../index'
import { lendingEvents, type LendingEvent, type NewLendingEvent } from '../schema'
import { sql } from 'drizzle-orm'

export class LendingRepository {
  async create(lendingData: NewLendingEvent): Promise<LendingEvent> {
    const [lending] = await database.insert(lendingEvents).values(lendingData).returning()
    return lending
  }

  async findById(id: string): Promise<LendingEvent | null> {
    const [lending] = await database.select().from(lendingEvents).where(eq(lendingEvents.id, id)).limit(1)
    return lending || null
  }

  async findByPositionId(positionId: string): Promise<LendingEvent | null> {
    const [lending] = await database.select().from(lendingEvents).where(eq(lendingEvents.positionId, positionId)).limit(1)
    return lending || null
  }

  async findByUserId(userId: number, limit = 50, offset = 0): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(eq(lendingEvents.userId, userId))
      .orderBy(desc(lendingEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findByUserIdAndStatus(
    userId: number,
    status: 'active' | 'withdrawn' | 'failed',
    limit = 50,
    offset = 0
  ): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(and(eq(lendingEvents.userId, userId), eq(lendingEvents.status, status)))
      .orderBy(desc(lendingEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findActivePositions(): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(eq(lendingEvents.status, 'active'))
      .orderBy(desc(lendingEvents.createdAt))
  }

  async findActivePositionsByUser(userId: number): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(and(eq(lendingEvents.userId, userId), eq(lendingEvents.status, 'active')))
      .orderBy(desc(lendingEvents.createdAt))
  }

  async findByProtocol(protocol: string): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(eq(lendingEvents.lendingProtocol, protocol))
      .orderBy(desc(lendingEvents.createdAt))
  }

  async findByTokenMint(tokenMint: string): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(eq(lendingEvents.tokenMint, tokenMint))
      .orderBy(desc(lendingEvents.createdAt))
  }

  async updateStatus(
    id: string,
    status: 'active' | 'withdrawn' | 'failed'
  ): Promise<LendingEvent | null> {
    const [lending] = await database
      .update(lendingEvents)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(lendingEvents.id, id))
      .returning()
    return lending || null
  }

  async updateStatusByPositionId(
    positionId: string,
    status: 'active' | 'withdrawn' | 'failed'
  ): Promise<LendingEvent | null> {
    const [lending] = await database
      .update(lendingEvents)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(lendingEvents.positionId, positionId))
      .returning()
    return lending || null
  }

  async updateApr(positionId: string, apr: number): Promise<LendingEvent | null> {
    const [lending] = await database
      .update(lendingEvents)
      .set({
        apr: apr.toString(),
        updatedAt: new Date()
      })
      .where(eq(lendingEvents.positionId, positionId))
      .returning()
    return lending || null
  }

  async getLendingStatsByUser(userId: number): Promise<{
    totalPositions: number
    activePositions: number
    withdrawnPositions: number
    failedPositions: number
    totalLentUsd: number
    totalEarnedUsd: number
  }> {
    const [result] = await database
      .select({
        totalPositions: sql<number>`COUNT(*)`,
        activePositions: sql<number>`COUNT(CASE WHEN ${lendingEvents.status} = 'active' THEN 1 END)`,
        withdrawnPositions: sql<number>`COUNT(CASE WHEN ${lendingEvents.status} = 'withdrawn' THEN 1 END)`,
        failedPositions: sql<number>`COUNT(CASE WHEN ${lendingEvents.status} = 'failed' THEN 1 END)`,
        totalLentUsd: sql<number>`0`, // Price calculation now handled via Jupiter API + Redis
        totalEarnedUsd: sql<number>`0` // Price calculation now handled via Jupiter API + Redis
      })
      .from(lendingEvents)
      // Token metadata now handled via Jupiter API + Redis
      .where(eq(lendingEvents.userId, userId))
      .groupBy(lendingEvents.userId)
    
    return result || {
      totalPositions: 0,
      activePositions: 0,
      withdrawnPositions: 0,
      failedPositions: 0,
      totalLentUsd: 0,
      totalEarnedUsd: 0
    }
  }

  async getTotalLentByUser(userId: number): Promise<{ totalLentUsd: number }> {
    // Note: Price calculation now handled via Jupiter API + Redis
    // This method returns 0 as we no longer store token prices in database
    return { totalLentUsd: 0 }
  }

  async getTotalEarnedByUser(userId: number): Promise<{ totalEarnedUsd: number }> {
    // Note: Price calculation now handled via Jupiter API + Redis
    // This method returns 0 as we no longer store token prices in database
    return { totalEarnedUsd: 0 }
  }

  async getPositionsByProtocol(protocol: string): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(and(eq(lendingEvents.lendingProtocol, protocol), eq(lendingEvents.status, 'active')))
      .orderBy(desc(lendingEvents.createdAt))
  }

  async getPositionsByToken(tokenMint: string): Promise<LendingEvent[]> {
    return await database
      .select()
      .from(lendingEvents)
      .where(and(eq(lendingEvents.tokenMint, tokenMint), eq(lendingEvents.status, 'active')))
      .orderBy(desc(lendingEvents.createdAt))
  }

  async delete(id: string): Promise<boolean> {
    const result = await database.delete(lendingEvents).where(eq(lendingEvents.id, id))
    return result.length > 0
  }

  async deleteByPositionId(positionId: string): Promise<boolean> {
    const result = await database.delete(lendingEvents).where(eq(lendingEvents.positionId, positionId))
    return result.length > 0
  }
}

export const lendingRepository = new LendingRepository()

