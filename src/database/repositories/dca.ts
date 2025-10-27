import { eq, and, desc, gte, lte } from 'drizzle-orm'
import { database } from '../index'
import { dcaEvents, type DcaEvent, type NewDcaEvent } from '../schema'
import { sql } from 'drizzle-orm'

export class DcaRepository {
  async create(dcaData: NewDcaEvent): Promise<DcaEvent> {
    const [dca] = await database.insert(dcaEvents).values(dcaData).returning()
    return dca
  }

  async findById(id: string): Promise<DcaEvent | null> {
    const [dca] = await database.select().from(dcaEvents).where(eq(dcaEvents.id, id)).limit(1)
    return dca || null
  }

  async findByOrderKey(orderKey: string): Promise<DcaEvent | null> {
    const [dca] = await database.select().from(dcaEvents).where(eq(dcaEvents.orderKey, orderKey)).limit(1)
    return dca || null
  }

  async findByUserId(userId: number, limit = 50, offset = 0): Promise<DcaEvent[]> {
    return await database
      .select()
      .from(dcaEvents)
      .where(eq(dcaEvents.userId, userId))
      .orderBy(desc(dcaEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findByUserIdAndStatus(
    userId: number,
    status: 'active' | 'paused' | 'completed' | 'cancelled',
    limit = 50,
    offset = 0
  ): Promise<DcaEvent[]> {
    return await database
      .select()
      .from(dcaEvents)
      .where(and(eq(dcaEvents.userId, userId), eq(dcaEvents.status, status)))
      .orderBy(desc(dcaEvents.createdAt))
      .limit(limit)
      .offset(offset)
  }

  async findActiveStrategies(): Promise<DcaEvent[]> {
    return await database
      .select()
      .from(dcaEvents)
      .where(eq(dcaEvents.status, 'active'))
      .orderBy(desc(dcaEvents.createdAt))
  }

  async findStrategiesToExecute(): Promise<DcaEvent[]> {
    const now = new Date()
    return await database
      .select()
      .from(dcaEvents)
      .where(
        and(
          eq(dcaEvents.status, 'active'),
          // Add logic to find strategies that need execution based on frequency
          // This would depend on your specific execution logic
        )
      )
      .orderBy(desc(dcaEvents.createdAt))
  }

  async updateStatus(
    id: string,
    status: 'active' | 'paused' | 'completed' | 'cancelled'
  ): Promise<DcaEvent | null> {
    const [dca] = await database
      .update(dcaEvents)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(dcaEvents.id, id))
      .returning()
    return dca || null
  }

  async updateStatusByOrderKey(
    orderKey: string,
    status: 'active' | 'paused' | 'completed' | 'cancelled'
  ): Promise<DcaEvent | null> {
    const [dca] = await database
      .update(dcaEvents)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(dcaEvents.orderKey, orderKey))
      .returning()
    return dca || null
  }

  async incrementCyclesExecuted(id: string): Promise<DcaEvent | null> {
    const [dca] = await database
      .update(dcaEvents)
      .set({
        cyclesExecuted: sql`${dcaEvents.cyclesExecuted} + 1`,
        lastExecutionAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(dcaEvents.id, id))
      .returning()
    return dca || null
  }

  async incrementCyclesExecutedByOrderKey(orderKey: string): Promise<DcaEvent | null> {
    const [dca] = await database
      .update(dcaEvents)
      .set({
        cyclesExecuted: sql`${dcaEvents.cyclesExecuted} + 1`,
        lastExecutionAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(dcaEvents.orderKey, orderKey))
      .returning()
    return dca || null
  }

  async getDcaStatsByUser(userId: number): Promise<{
    totalStrategies: number
    activeStrategies: number
    pausedStrategies: number
    completedStrategies: number
    totalCyclesExecuted: number
  }> {
    const [result] = await database
      .select({
        totalStrategies: sql<number>`COUNT(*)`,
        activeStrategies: sql<number>`COUNT(CASE WHEN ${dcaEvents.status} = 'active' THEN 1 END)`,
        pausedStrategies: sql<number>`COUNT(CASE WHEN ${dcaEvents.status} = 'paused' THEN 1 END)`,
        completedStrategies: sql<number>`COUNT(CASE WHEN ${dcaEvents.status} = 'completed' THEN 1 END)`,
        totalCyclesExecuted: sql<number>`COALESCE(SUM(${dcaEvents.cyclesExecuted}), 0)`
      })
      .from(dcaEvents)
      .where(eq(dcaEvents.userId, userId))
      .groupBy(dcaEvents.userId)
    
    return result || {
      totalStrategies: 0,
      activeStrategies: 0,
      pausedStrategies: 0,
      completedStrategies: 0,
      totalCyclesExecuted: 0
    }
  }

  async getTotalVolumeByUser(userId: number): Promise<{ totalVolumeUsd: number }> {
    // Note: Price calculation now handled via Jupiter API + Redis
    // This method returns 0 as we no longer store token prices in database
    return { totalVolumeUsd: 0 }
  }

  async delete(id: string): Promise<boolean> {
    const result = await database.delete(dcaEvents).where(eq(dcaEvents.id, id))
    return result.length > 0
  }

  async deleteByOrderKey(orderKey: string): Promise<boolean> {
    const result = await database.delete(dcaEvents).where(eq(dcaEvents.orderKey, orderKey))
    return result.length > 0
  }
}

export const dcaRepository = new DcaRepository()

