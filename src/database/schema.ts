import { pgTable, bigint, text, timestamp, uuid, numeric, integer, pgEnum, boolean } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Enums
export const swapStatusEnum = pgEnum('swap_status', ['pending', 'confirmed', 'failed'])
export const dcaStatusEnum = pgEnum('dca_status', ['active', 'paused', 'completed', 'cancelled'])
export const dcaFrequencyEnum = pgEnum('dca_frequency', ['5min', 'daily', 'weekly', 'monthly'])
export const limitOrderStatusEnum = pgEnum('limit_order_status', ['open', 'filled', 'cancelled', 'expired'])
export const limitOrderSideEnum = pgEnum('limit_order_side', ['buy', 'sell'])
export const lendingActionEnum = pgEnum('lending_action', ['lend', 'withdraw'])
export const lendingStatusEnum = pgEnum('lending_status', ['active', 'withdrawn', 'failed'])

// Users table
export const users = pgTable('users', {
  id: bigint('id', { mode: 'number' }).primaryKey(), // Telegram user ID
  username: text('username'),
  firstName: text('first_name').notNull(),
  walletAddress: text('wallet_address').unique().notNull(),
  privyWalletId: text('privy_wallet_id').unique().notNull(),
  referralCode: text('referral_code').unique().notNull(),
  referredBy: bigint('referred_by', { mode: 'number' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Token metadata is now handled via Jupiter API + Redis cache
// No database table needed

// Swap events table - ID is the transaction signature
export const swapEvents = pgTable('swap_events', {
  id: text('id').primaryKey(), // Transaction signature from Jupiter API execute response
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  inputMint: text('input_mint').notNull(), // No foreign key - using Jupiter API
  outputMint: text('output_mint').notNull(), // No foreign key - using Jupiter API
  inputAmount: numeric('input_amount', { precision: 20, scale: 8 }).notNull(),
  outputAmount: numeric('output_amount', { precision: 20, scale: 8 }).notNull(),
  inputSymbol: text('input_symbol').notNull(),
  outputSymbol: text('output_symbol').notNull(),
  status: swapStatusEnum('status').notNull().default('pending'),
  errorMessage: text('error_message'),
  // Jupiter API fields
  otherAmountThreshold: numeric('other_amount_threshold', { precision: 20, scale: 8 }),
  swapMode: text('swap_mode'),
  slippageBps: integer('slippage_bps'),
  priceImpactPct: numeric('price_impact_pct', { precision: 10, scale: 8 }),
  platformFeeAmount: numeric('platform_fee_amount', { precision: 20, scale: 8 }),
  platformFeeBps: integer('platform_fee_bps'),
  routePlan: text('route_plan'), // JSON string
  requestId: text('request_id'),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

// DCA events table - ID is the on-chain position address (orderKey from Jupiter)
export const dcaEvents = pgTable('dca_events', {
  id: text('id').primaryKey(), // On-chain position address (orderKey from Jupiter Recurring API)
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  inputMint: text('input_mint').notNull(), // No foreign key - using Jupiter API
  outputMint: text('output_mint').notNull(), // No foreign key - using Jupiter API
  amountPerCycle: numeric('amount_per_cycle', { precision: 20, scale: 8 }).notNull(),
  frequency: dcaFrequencyEnum('frequency').notNull(),
  totalCycles: integer('total_cycles').notNull().default(10),
  cyclesExecuted: integer('cycles_executed').notNull().default(0),
  orderKey: text('order_key').unique().notNull(),
  status: dcaStatusEnum('status').notNull().default('active'),
  lastExecutionAt: timestamp('last_execution_at'),
  // Jupiter API fields
  recurringType: text('recurring_type'),
  userPubkey: text('user_pubkey'),
  depositSignature: text('deposit_signature'), // Signature from createRecurringOrder
  executionSignatures: text('execution_signatures'), // JSON array of execution signatures
  requestId: text('request_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Limit order events table - ID is the on-chain position address (order from Jupiter)
export const limitOrderEvents = pgTable('limit_order_events', {
  id: text('id').primaryKey(), // On-chain position address (order from Jupiter Trigger API)
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  inputMint: text('input_mint').notNull(), // No foreign key - using Jupiter API
  outputMint: text('output_mint').notNull(), // No foreign key - using Jupiter API
  inputAmount: numeric('input_amount', { precision: 20, scale: 8 }).notNull(),
  triggerPrice: numeric('trigger_price', { precision: 20, scale: 8 }).notNull(),
  side: limitOrderSideEnum('side').notNull(),
  orderKey: text('order_key').unique().notNull(),
  status: limitOrderStatusEnum('status').notNull().default('open'),
  filledAmount: numeric('filled_amount', { precision: 20, scale: 8 }),
  // Jupiter API fields
  maker: text('maker'),
  expiredAt: timestamp('expired_at'),
  depositSignature: text('deposit_signature'), // Signature from createTriggerOrder
  executionSignatures: text('execution_signatures'), // JSON array of execution signatures
  requestId: text('request_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Lending events table - ID is the transaction signature
export const lendingEvents = pgTable('lending_events', {
  id: text('id').primaryKey(), // Transaction signature from lending execution
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  tokenMint: text('token_mint').notNull(), // No foreign key - using Jupiter API
  amount: numeric('amount', { precision: 20, scale: 8 }).notNull(),
  action: lendingActionEnum('action').notNull(),
  apr: numeric('apr', { precision: 10, scale: 4 }),
  lendingProtocol: text('lending_protocol').notNull(),
  positionId: text('position_id'),
  status: lendingStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Token statistics table (Jupiter stats cache)
export const tokenStats = pgTable('token_stats', {
  id: uuid('id').primaryKey().defaultRandom(),
  mintAddress: text('mint_address').notNull(), // No foreign key - using Jupiter API
  priceUsd: numeric('price_usd', { precision: 20, scale: 8 }),
  marketCap: numeric('market_cap', { precision: 20, scale: 8 }),
  volume24h: numeric('volume_24h', { precision: 20, scale: 8 }),
  priceChange24h: numeric('price_change_24h', { precision: 10, scale: 4 }),
  interval: text('interval').notNull(), // '1m', '5m', '15m', '1h', '4h', '1d'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Referral stats table
export const referralStats = pgTable('referral_stats', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  totalReferrals: integer('total_referrals').notNull().default(0),
  rewardsEarnedUsd: numeric('rewards_earned_usd', { precision: 20, scale: 2 }).notNull().default('0'),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  referredByUser: one(users, {
    fields: [users.referredBy],
    references: [users.id]
  }),
  referrals: many(users, {
    relationName: 'userReferrals'
  }),
  swapEvents: many(swapEvents),
  dcaEvents: many(dcaEvents),
  limitOrderEvents: many(limitOrderEvents),
  lendingEvents: many(lendingEvents),
  referralStats: one(referralStats)
}))

// Token metadata relations removed - using Jupiter API + Redis

export const swapEventsRelations = relations(swapEvents, ({ one }) => ({
  user: one(users, {
    fields: [swapEvents.userId],
    references: [users.id]
  })
  // Token relations removed - using Jupiter API + Redis
}))

export const dcaEventsRelations = relations(dcaEvents, ({ one }) => ({
  user: one(users, {
    fields: [dcaEvents.userId],
    references: [users.id]
  })
  // Token relations removed - using Jupiter API + Redis
}))

export const limitOrderEventsRelations = relations(limitOrderEvents, ({ one }) => ({
  user: one(users, {
    fields: [limitOrderEvents.userId],
    references: [users.id]
  })
  // Token relations removed - using Jupiter API + Redis
}))

export const lendingEventsRelations = relations(lendingEvents, ({ one }) => ({
  user: one(users, {
    fields: [lendingEvents.userId],
    references: [users.id]
  })
  // Token relations removed - using Jupiter API + Redis
}))

export const tokenStatsRelations = relations(tokenStats, ({ one }) => ({
  // Token relations removed - using Jupiter API + Redis
}))

export const referralStatsRelations = relations(referralStats, ({ one }) => ({
  user: one(users, {
    fields: [referralStats.userId],
    references: [users.id]
  })
}))

// Export types
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type SwapEvent = typeof swapEvents.$inferSelect
export type NewSwapEvent = typeof swapEvents.$inferInsert

export type DcaEvent = typeof dcaEvents.$inferSelect
export type NewDcaEvent = typeof dcaEvents.$inferInsert

export type LimitOrderEvent = typeof limitOrderEvents.$inferSelect
export type NewLimitOrderEvent = typeof limitOrderEvents.$inferInsert

export type LendingEvent = typeof lendingEvents.$inferSelect
export type NewLendingEvent = typeof lendingEvents.$inferInsert

export type TokenStats = typeof tokenStats.$inferSelect
export type NewTokenStats = typeof tokenStats.$inferInsert

export type ReferralStats = typeof referralStats.$inferSelect
export type NewReferralStats = typeof referralStats.$inferInsert

// Token metadata types removed - using Jupiter API + Redis
