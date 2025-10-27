import { eq, and, desc, gte, lte, sql } from 'drizzle-orm'
import { database } from '../index'
import { limitOrderEvents, type LimitOrderEvent, type NewLimitOrderEvent } from '../schema'

export class LimitOrdersRepository {
  async create(limitOrderData: NewLimitOrderEvent): Promise<LimitOrderEvent> {
    const [limitOrder] = await database.insert(limitOrderEvents).values(limitOrderData).returning()
    return limitOrder
  }

  async findById(id: string): Promise<LimitOrderEvent | null> {
    const [limitOrder] = await database.select().from(limitOrderEvents).where(eq(limitOrderEvents.id, id)).limit(1)
    return limitOrder || null
  }

  async findByOrderKey(orderKey: string): Promise<LimitOrderEvent | null> {
    const [limitOrder] = await database.select().from(limitOrderEvents).where(eq(limitOrderEvents.orderKey, orderKey)).limit(1)
    return limitOrder || null
  }

  async findByUserId(userId: number, limit = 50, offset = 0): Promise<LimitOrderEvent[]> {
    return await database
      .select()
      .from(limitOrderEvents)
      .where(eq(limitOrderEvents.userId, userId))
      .orderBy(desc(limitOrderEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findByUserIdAndStatus(
    userId: number,
    status: 'open' | 'filled' | 'cancelled' | 'expired',
    limit = 50,
    offset = 0
  ): Promise<LimitOrderEvent[]> {
    return await database
      .select()
      .from(limitOrderEvents)
      .where(and(eq(limitOrderEvents.userId, userId), eq(limitOrderEvents.status, status)))
      .orderBy(desc(limitOrderEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findOpenOrders(): Promise<LimitOrderEvent[]> {
    return await database
      .select()
      .from(limitOrderEvents)
      .where(eq(limitOrderEvents.status, 'open'))
      .orderBy(desc(limitOrderEvents.createdAt))
  }

  async findOrdersToFill(): Promise<LimitOrderEvent[]> {
    // This would contain logic to find orders that should be filled based on current market price
    // Implementation depends on your specific price checking logic
    return await database
      .select()
      .from(limitOrderEvents)
      .where(eq(limitOrderEvents.status, 'open'))
      .orderBy(desc(limitOrderEvents.createdAt))
  }

  async updateStatus(
    id: string,
    status: 'open' | 'filled' | 'cancelled' | 'expired',
    filledAmount?: number
  ): Promise<LimitOrderEvent | null> {
    const [limitOrder] = await database
      .update(limitOrderEvents)
      .set({
        status,
        filledAmount: filledAmount ? filledAmount.toString() : null,
        updatedAt: new Date()
      })
      .where(eq(limitOrderEvents.id, id))
      .returning()
    return limitOrder || null
  }

  async updateStatusByOrderKey(
    orderKey: string,
    status: 'open' | 'filled' | 'cancelled' | 'expired',
    filledAmount?: number
  ): Promise<LimitOrderEvent | null> {
    const [limitOrder] = await database
      .update(limitOrderEvents)
      .set({
        status,
        filledAmount: filledAmount ? filledAmount.toString() : null,
        updatedAt: new Date()
      })
      .where(eq(limitOrderEvents.orderKey, orderKey))
      .returning()
    return limitOrder || null
  }

  async getLimitOrderStatsByUser(userId: number): Promise<{
    totalOrders: number
    openOrders: number
    filledOrders: number
    cancelledOrders: number
    expiredOrders: number
    totalVolumeUsd: number
  }> {
    const [result] = await database
      .select({
        totalOrders: sql<number>`COUNT(*)`,
        openOrders: sql<number>`COUNT(CASE WHEN ${limitOrderEvents.status} = 'open' THEN 1 END)`,
        filledOrders: sql<number>`COUNT(CASE WHEN ${limitOrderEvents.status} = 'filled' THEN 1 END)`,
        cancelledOrders: sql<number>`COUNT(CASE WHEN ${limitOrderEvents.status} = 'cancelled' THEN 1 END)`,
        expiredOrders: sql<number>`COUNT(CASE WHEN ${limitOrderEvents.status} = 'expired' THEN 1 END)`,
        totalVolumeUsd: sql<number>`0` // Price calculation now handled via Jupiter API + Redis
      })
      .from(limitOrderEvents)
      // Token metadata now handled via Jupiter API + Redis
      .where(eq(limitOrderEvents.userId, userId))
      .groupBy(limitOrderEvents.userId)
    
    return result || {
      totalOrders: 0,
      openOrders: 0,
      filledOrders: 0,
      cancelledOrders: 0,
      expiredOrders: 0,
      totalVolumeUsd: 0
    }
  }

  async getTotalVolumeByUser(userId: number): Promise<{ totalVolumeUsd: number }> {
    // Note: Price calculation now handled via Jupiter API + Redis
    // This method returns 0 as we no longer store token prices in database
    return { totalVolumeUsd: 0 }
  }

  async getOrdersByPriceRange(
    inputMint: string,
    outputMint: string,
    minPrice: string,
    maxPrice: string
  ): Promise<LimitOrderEvent[]> {
    return await database
      .select()
      .from(limitOrderEvents)
      .where(
        and(
          eq(limitOrderEvents.inputMint, inputMint),
          eq(limitOrderEvents.outputMint, outputMint),
          eq(limitOrderEvents.status, 'open'),
          gte(limitOrderEvents.triggerPrice, minPrice),
          lte(limitOrderEvents.triggerPrice, maxPrice)
        )
      )
      .orderBy(limitOrderEvents.triggerPrice)
  }

  async delete(id: string): Promise<boolean> {
    const result = await database.delete(limitOrderEvents).where(eq(limitOrderEvents.id, id))
    return result.length > 0
  }

  async deleteByOrderKey(orderKey: string): Promise<boolean> {
    const result = await database.delete(limitOrderEvents).where(eq(limitOrderEvents.orderKey, orderKey))
    return result.length > 0
  }

  async expireOldOrders(olderThan: Date): Promise<number> {
    const result = await database
      .update(limitOrderEvents)
      .set({
        status: 'expired',
        updatedAt: new Date()
      })
      .where(
        and(
          eq(limitOrderEvents.status, 'open'),
          lte(limitOrderEvents.createdAt, olderThan)
        )
      )
    
    return result.length
  }
}

export const limitOrdersRepository = new LimitOrdersRepository()

