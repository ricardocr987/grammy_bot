import { pgTable, bigint, text, timestamp, uuid, numeric, integer, pgEnum, boolean } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Enums
export const swapStatusEnum = pgEnum('swap_status', ['pending', 'confirmed', 'failed'])
export const dcaStatusEnum = pgEnum('dca_status', ['active', 'paused', 'completed', 'cancelled'])
export const dcaFrequencyEnum = pgEnum('dca_frequency', ['daily', 'weekly', 'monthly'])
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

// Token metadata table (Jupiter token cache)
export const tokenMetadata = pgTable('token_metadata', {
  mintAddress: text('mint_address').primaryKey(),
  symbol: text('symbol').notNull(),
  name: text('name').notNull(),
  decimals: integer('decimals').notNull(),
  logoUri: text('logo_uri'),
  coingeckoId: text('coingecko_id'),
  priceUsd: numeric('price_usd', { precision: 20, scale: 8 }),
  priceUpdatedAt: timestamp('price_updated_at'),
  // Jupiter MintInformation fields
  twitter: text('twitter'),
  telegram: text('telegram'),
  website: text('website'),
  dev: text('dev'),
  circSupply: numeric('circ_supply', { precision: 20, scale: 8 }),
  totalSupply: numeric('total_supply', { precision: 20, scale: 8 }),
  tokenProgram: text('token_program'),
  launchpad: text('launchpad'),
  partnerConfig: text('partner_config'),
  graduatedPool: text('graduated_pool'),
  graduatedAt: timestamp('graduated_at'),
  holderCount: integer('holder_count'),
  fdv: numeric('fdv', { precision: 20, scale: 8 }),
  mcap: numeric('mcap', { precision: 20, scale: 8 }),
  priceBlockId: integer('price_block_id'),
  liquidity: numeric('liquidity', { precision: 20, scale: 8 }),
  // Audit fields
  isSus: boolean('is_sus').default(false),
  mintAuthorityDisabled: boolean('mint_authority_disabled').default(false),
  freezeAuthorityDisabled: boolean('freeze_authority_disabled').default(false),
  topHoldersPercentage: numeric('top_holders_percentage', { precision: 5, scale: 2 }),
  devBalancePercentage: numeric('dev_balance_percentage', { precision: 5, scale: 2 }),
  devMigrations: integer('dev_migrations').default(0),
  // Organic score
  organicScore: integer('organic_score').default(0),
  organicScoreLabel: text('organic_score_label'), // 'high' | 'medium' | 'low'
  isVerified: boolean('is_verified').default(false),
  cexes: text('cexes'), // JSON array of strings
  tags: text('tags'), // JSON array of strings
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Swap events table - ID is the transaction signature
export const swapEvents = pgTable('swap_events', {
  id: text('id').primaryKey(), // Transaction signature from Jupiter API execute response
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  inputMint: text('input_mint').notNull().references(() => tokenMetadata.mintAddress),
  outputMint: text('output_mint').notNull().references(() => tokenMetadata.mintAddress),
  inputAmount: numeric('input_amount', { precision: 20, scale: 8 }).notNull(),
  outputAmount: numeric('output_amount', { precision: 20, scale: 8 }).notNull(),
  inputSymbol: text('input_symbol').notNull(),
  outputSymbol: text('output_symbol').notNull(),
  status: swapStatusEnum('status').notNull().default('pending'),
  errorMessage: text('error_message'),
  // Jupiter Ultra API fields
  otherAmountThreshold: numeric('other_amount_threshold', { precision: 20, scale: 8 }),
  swapMode: text('swap_mode'),
  slippageBps: integer('slippage_bps'),
  priceImpactPct: numeric('price_impact_pct', { precision: 10, scale: 6 }),
  platformFeeAmount: numeric('platform_fee_amount', { precision: 20, scale: 8 }),
  platformFeeBps: integer('platform_fee_bps'),
  routePlan: text('route_plan'), // JSON array of route plan objects
  requestId: text('request_id'),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

// DCA events table - ID is the on-chain position address (orderKey from Jupiter)
export const dcaEvents = pgTable('dca_events', {
  id: text('id').primaryKey(), // On-chain position address (orderKey from Jupiter Recurring API)
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  inputMint: text('input_mint').notNull().references(() => tokenMetadata.mintAddress),
  outputMint: text('output_mint').notNull().references(() => tokenMetadata.mintAddress),
  amountPerCycle: numeric('amount_per_cycle', { precision: 20, scale: 8 }).notNull(),
  frequency: dcaFrequencyEnum('frequency').notNull(),
  totalCycles: integer('total_cycles').notNull().default(10),
  cyclesExecuted: integer('cycles_executed').notNull().default(0),
  status: dcaStatusEnum('status').notNull().default('active'),
  lastExecutionAt: timestamp('last_execution_at'),
  // Jupiter Recurring API fields
  userPubkey: text('user_pubkey').notNull(),
  orderKey: text('order_key').unique().notNull(),
  inDeposited: numeric('in_deposited', { precision: 20, scale: 8 }),
  inWithdrawn: numeric('in_withdrawn', { precision: 20, scale: 8 }),
  inLeft: numeric('in_left', { precision: 20, scale: 8 }),
  inUsed: numeric('in_used', { precision: 20, scale: 8 }),
  outReceived: numeric('out_received', { precision: 20, scale: 8 }),
  outWithdrawn: numeric('out_withdrawn', { precision: 20, scale: 8 }),
  cycleFrequency: text('cycle_frequency'), // For time-based recurring
  orderInterval: text('order_interval'), // For price-based recurring
  minOutAmount: numeric('min_out_amount', { precision: 20, scale: 8 }),
  maxOutAmount: numeric('max_out_amount', { precision: 20, scale: 8 }),
  incrementalUsdValue: numeric('incremental_usd_value', { precision: 20, scale: 8 }),
  supposedUsdValue: numeric('supposed_usd_value', { precision: 20, scale: 8 }),
  estimatedUsdcValueSpent: numeric('estimated_usdc_value_spent', { precision: 20, scale: 8 }),
  // Raw amounts (with decimals)
  rawInDeposited: numeric('raw_in_deposited', { precision: 20, scale: 8 }),
  rawInWithdrawn: numeric('raw_in_withdrawn', { precision: 20, scale: 8 }),
  rawInLeft: numeric('raw_in_left', { precision: 20, scale: 8 }),
  rawInUsed: numeric('raw_in_used', { precision: 20, scale: 8 }),
  rawOutReceived: numeric('raw_out_received', { precision: 20, scale: 8 }),
  rawOutWithdrawn: numeric('raw_out_withdrawn', { precision: 20, scale: 8 }),
  rawInAmountPerCycle: numeric('raw_in_amount_per_cycle', { precision: 20, scale: 8 }),
  rawMinOutAmount: numeric('raw_min_out_amount', { precision: 20, scale: 8 }),
  rawMaxOutAmount: numeric('raw_max_out_amount', { precision: 20, scale: 8 }),
  rawIncrementalUsdValue: numeric('raw_incremental_usd_value', { precision: 20, scale: 8 }),
  rawSupposedUsdValue: numeric('raw_supposed_usd_value', { precision: 20, scale: 8 }),
  rawEstimatedUsdcValueSpent: numeric('raw_estimated_usdc_value_spent', { precision: 20, scale: 8 }),
  // Transaction signatures
  depositSignature: text('deposit_signature'), // Signature from createRecurringOrder
  executionSignatures: text('execution_signatures'), // JSON array of execution signatures
  // Additional fields
  userClosed: boolean('user_closed').default(false),
  closedBy: text('closed_by'),
  openTx: text('open_tx'),
  closeTx: text('close_tx'),
  startAt: timestamp('start_at'),
  requestId: text('request_id'),
  recurringType: text('recurring_type'), // 'time' | 'price'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Limit order events table - ID is the on-chain position address (order from Jupiter)
export const limitOrderEvents = pgTable('limit_order_events', {
  id: text('id').primaryKey(), // On-chain position address (order from Jupiter Trigger API)
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  inputMint: text('input_mint').notNull().references(() => tokenMetadata.mintAddress),
  outputMint: text('output_mint').notNull().references(() => tokenMetadata.mintAddress),
  inputAmount: numeric('input_amount', { precision: 20, scale: 8 }).notNull(),
  triggerPrice: numeric('trigger_price', { precision: 20, scale: 8 }).notNull(),
  side: limitOrderSideEnum('side').notNull(),
  orderKey: text('order_key').unique().notNull(), // Jupiter order key
  status: limitOrderStatusEnum('status').notNull().default('open'),
  filledAmount: numeric('filled_amount', { precision: 20, scale: 8 }),
  // Jupiter Trigger API fields
  maker: text('maker').notNull(),
  payer: text('payer').notNull(),
  makingAmount: numeric('making_amount', { precision: 20, scale: 8 }).notNull(),
  takingAmount: numeric('taking_amount', { precision: 20, scale: 8 }).notNull(),
  remainingMakingAmount: numeric('remaining_making_amount', { precision: 20, scale: 8 }),
  remainingTakingAmount: numeric('remaining_taking_amount', { precision: 20, scale: 8 }),
  rawMakingAmount: numeric('raw_making_amount', { precision: 20, scale: 8 }),
  rawTakingAmount: numeric('raw_taking_amount', { precision: 20, scale: 8 }),
  rawRemainingMakingAmount: numeric('raw_remaining_making_amount', { precision: 20, scale: 8 }),
  rawRemainingTakingAmount: numeric('raw_remaining_taking_amount', { precision: 20, scale: 8 }),
  slippageBps: integer('slippage_bps'),
  feeBps: integer('fee_bps'),
  expiredAt: timestamp('expired_at'),
  // Transaction signatures
  depositSignature: text('deposit_signature'), // Signature from createTriggerOrder
  executionSignatures: text('execution_signatures'), // JSON array of execution signatures
  openTx: text('open_tx'),
  closeTx: text('close_tx'),
  programVersion: text('program_version'),
  requestId: text('request_id'),
  computeUnitPrice: numeric('compute_unit_price', { precision: 20, scale: 8 }),
  feeAccount: text('fee_account'),
  wrapAndUnwrapSol: boolean('wrap_and_unwrap_sol').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Lending events table - ID is the transaction signature
export const lendingEvents = pgTable('lending_events', {
  id: text('id').primaryKey(), // Transaction signature from lending execution
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  walletAddress: text('wallet_address').notNull(),
  tokenMint: text('token_mint').notNull().references(() => tokenMetadata.mintAddress),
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
  mintAddress: text('mint_address').notNull().references(() => tokenMetadata.mintAddress),
  interval: text('interval').notNull(), // '5m', '1h', '6h', '24h'
  priceChange: numeric('price_change', { precision: 10, scale: 6 }),
  holderChange: integer('holder_change'),
  liquidityChange: numeric('liquidity_change', { precision: 10, scale: 6 }),
  volumeChange: numeric('volume_change', { precision: 10, scale: 6 }),
  buyVolume: numeric('buy_volume', { precision: 20, scale: 8 }),
  sellVolume: numeric('sell_volume', { precision: 20, scale: 8 }),
  buyOrganicVolume: numeric('buy_organic_volume', { precision: 20, scale: 8 }),
  sellOrganicVolume: numeric('sell_organic_volume', { precision: 20, scale: 8 }),
  numBuys: integer('num_buys'),
  numSells: integer('num_sells'),
  numTraders: integer('num_traders'),
  numOrganicBuyers: integer('num_organic_buyers'),
  numNetBuyers: integer('num_net_buyers'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Referral stats table
export const referralStats = pgTable('referral_stats', {
  userId: bigint('user_id', { mode: 'number' }).primaryKey().references(() => users.id),
  totalReferrals: integer('total_referrals').notNull().default(0),
  activeReferrals: integer('active_referrals').notNull().default(0),
  totalVolumeUsd: numeric('total_volume_usd', { precision: 20, scale: 2 }).notNull().default('0'),
  rewardsEarnedUsd: numeric('rewards_earned_usd', { precision: 20, scale: 2 }).notNull().default('0'),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

// Composite indexes for better query performance
// Note: These indexes are defined in the migration files for better performance
// The Drizzle ORM has limitations with complex index definitions in schema files

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  swapEvents: many(swapEvents),
  dcaEvents: many(dcaEvents),
  limitOrderEvents: many(limitOrderEvents),
  lendingEvents: many(lendingEvents),
  referralStats: one(referralStats),
  referredBy: one(users, {
    fields: [users.referredBy],
    references: [users.id]
  }),
  referrals: many(users, {
    relationName: 'userReferrals'
  })
}))

export const tokenMetadataRelations = relations(tokenMetadata, ({ many }) => ({
  swapEventsAsInput: many(swapEvents, { relationName: 'inputToken' }),
  swapEventsAsOutput: many(swapEvents, { relationName: 'outputToken' }),
  dcaEventsAsInput: many(dcaEvents, { relationName: 'dcaInputToken' }),
  dcaEventsAsOutput: many(dcaEvents, { relationName: 'dcaOutputToken' }),
  limitOrderEventsAsInput: many(limitOrderEvents, { relationName: 'limitOrderInputToken' }),
  limitOrderEventsAsOutput: many(limitOrderEvents, { relationName: 'limitOrderOutputToken' }),
  lendingEvents: many(lendingEvents),
  tokenStats: many(tokenStats)
}))

export const swapEventsRelations = relations(swapEvents, ({ one }) => ({
  user: one(users, {
    fields: [swapEvents.userId],
    references: [users.id]
  }),
  inputToken: one(tokenMetadata, {
    fields: [swapEvents.inputMint],
    references: [tokenMetadata.mintAddress],
    relationName: 'inputToken'
  }),
  outputToken: one(tokenMetadata, {
    fields: [swapEvents.outputMint],
    references: [tokenMetadata.mintAddress],
    relationName: 'outputToken'
  })
}))

export const dcaEventsRelations = relations(dcaEvents, ({ one }) => ({
  user: one(users, {
    fields: [dcaEvents.userId],
    references: [users.id]
  }),
  inputToken: one(tokenMetadata, {
    fields: [dcaEvents.inputMint],
    references: [tokenMetadata.mintAddress],
    relationName: 'dcaInputToken'
  }),
  outputToken: one(tokenMetadata, {
    fields: [dcaEvents.outputMint],
    references: [tokenMetadata.mintAddress],
    relationName: 'dcaOutputToken'
  })
}))

export const limitOrderEventsRelations = relations(limitOrderEvents, ({ one }) => ({
  user: one(users, {
    fields: [limitOrderEvents.userId],
    references: [users.id]
  }),
  inputToken: one(tokenMetadata, {
    fields: [limitOrderEvents.inputMint],
    references: [tokenMetadata.mintAddress],
    relationName: 'limitOrderInputToken'
  }),
  outputToken: one(tokenMetadata, {
    fields: [limitOrderEvents.outputMint],
    references: [tokenMetadata.mintAddress],
    relationName: 'limitOrderOutputToken'
  })
}))

export const lendingEventsRelations = relations(lendingEvents, ({ one }) => ({
  user: one(users, {
    fields: [lendingEvents.userId],
    references: [users.id]
  }),
  token: one(tokenMetadata, {
    fields: [lendingEvents.tokenMint],
    references: [tokenMetadata.mintAddress]
  })
}))

export const tokenStatsRelations = relations(tokenStats, ({ one }) => ({
  token: one(tokenMetadata, {
    fields: [tokenStats.mintAddress],
    references: [tokenMetadata.mintAddress]
  })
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
export type TokenMetadata = typeof tokenMetadata.$inferSelect
export type NewTokenMetadata = typeof tokenMetadata.$inferInsert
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

