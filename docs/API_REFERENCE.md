# API Reference - grammY Bot

This document provides a comprehensive reference for all APIs, interfaces, and components in the Signalor Bot.

## 📚 Table of Contents

- [Bot Context](#bot-context)
- [Session Management](#session-management)
- [Middleware](#middleware)
- [Handlers](#handlers)
- [Conversations](#conversations)
- [UI Components](#ui-components)
- [Services](#services)
- [Database](#database)
- [Types](#types)
- [Utilities](#utilities)

## 🤖 Bot Context

### BotContext Interface

```typescript
interface BotContext extends Context, SessionFlavor<SessionData> {
  db: typeof database
  wallet?: WalletInfo
  user?: UserInfo
  referralCode?: string
  rateLimit?: RateLimitInfo
}
```

**Properties:**

- `db`: Database instance for data operations
- `wallet`: User's wallet information (if connected)
- `user`: User profile information
- `referralCode`: User's referral code
- `rateLimit`: Rate limiting information

### Context Extension

The bot extends grammY's base context with custom properties for enhanced functionality.

## 📝 Session Management

### SessionData Interface

```typescript
interface SessionData {
  user?: UserInfo
  wallet?: WalletInfo
  referralCode?: string
  currentConversation?: ConversationState
  currentMenu?: string
  menuHistory?: string[]
  lastActivity?: Date
}
```

**Properties:**

- `user`: User profile data
- `wallet`: Wallet connection information
- `referralCode`: User's unique referral code
- `currentConversation`: Active conversation state
- `currentMenu`: Current menu identifier
- `menuHistory`: Navigation history stack
- `lastActivity`: Last user activity timestamp

### ConversationState Interface

```typescript
interface ConversationState {
  type: 'swap' | 'limit-order' | 'dca' | 'lending'
  step: number
  data: {
    inputToken?: TokenInfo
    outputToken?: TokenInfo
    amount?: string
    [key: string]: any
  }
}
```

**Properties:**

- `type`: Type of conversation being executed
- `step`: Current step in the conversation
- `data`: Conversation-specific data storage

### Session Middleware

```typescript
// middleware/grammy-session.ts
import { session } from 'grammy'
import { redisSessionStore } from '../services/redis/grammy-session-store'

export const sessionMiddleware = session({
  store: redisSessionStore,
  getSessionKey: (ctx) => {
    if (!ctx.from?.id) return undefined
    return `session:${ctx.from.id}`
  },
  defaultSession: (): SessionData => ({
    lastActivity: new Date()
  })
})
```

## 🔧 Middleware

### Logging Middleware

```typescript
// middleware/logging.ts
export async function loggingMiddleware(ctx: BotContext, next: () => Promise<void>): Promise<void>
```

**Purpose:** Logs all incoming requests and responses.

**Features:**
- Request/response logging
- Performance timing
- Error logging
- User context tracking

### Rate Limit Middleware

```typescript
// middleware/rateLimit.ts
export function createRateLimitMiddleware(options: RateLimitOptions): MiddlewareFn<BotContext>
```

**Options:**
```typescript
interface RateLimitOptions {
  windowMs: number
  maxRequests: number
  keyGenerator?: (ctx: BotContext) => string
  skipSuccessfulRequests?: boolean
}
```

**Purpose:** Prevents abuse by limiting requests per user.

### Wallet Middleware

```typescript
// middleware/wallet.ts
export async function walletMiddleware(ctx: BotContext, next: () => Promise<void>): Promise<void>
```

**Purpose:** Injects wallet information into context.

**Features:**
- Wallet address retrieval
- Privy integration
- Wallet validation

### Referral Middleware

```typescript
// middleware/referral.ts
export async function referralMiddleware(ctx: BotContext, next: () => Promise<void>): Promise<void>
```

**Purpose:** Processes referral codes and tracks referrals.

**Features:**
- Referral code extraction
- Referral tracking
- Reward calculation

### Error Handler Middleware

```typescript
// middleware/errorHandler.ts
export async function errorHandlerMiddleware(error: any, ctx: BotContext): Promise<void>
```

**Purpose:** Centralized error handling and logging.

**Features:**
- Error logging
- User-friendly error messages
- Error recovery

## 🎯 Handlers

### Menu Handlers

```typescript
// menus/index.ts
export function setupMenuHandlers(bot: Bot<BotContext>): void
```

**Purpose:** Handles main menu navigation and display.

**Features:**
- Main menu display
- Submenu navigation
- Back button functionality
- Menu state management

### Command Handlers

```typescript
// commands/index.ts
export function setupCommands(bot: Bot<BotContext>): void
```

**Purpose:** Handles simple bot commands.

**Available Commands:**
- `/start` - Initialize bot and show main menu
- `/help` - Show help information

### Info Handlers

```typescript
// handlers/info-handlers.ts
export function setupInfoHandlers(bot: Bot<BotContext>): void
```

**Purpose:** Handles information display requests.

**Features:**
- Holdings display
- Position management
- Transaction history
- Activity tracking

## 💬 Conversations

### Swap Conversation

```typescript
// handlers/swap-handlers.ts
export function setupSwapHandlers(bot: Bot<BotContext>): void
```

**Purpose:** Multi-step token swapping process.

**Steps:**
1. Input token selection
2. Output token selection
3. Amount input
4. Confirmation
5. Execution

**Features:**
- Token selection with search
- Amount input with percentages
- Real-time price estimation
- Jupiter Ultra integration
- Transaction execution

### Lending Conversation

```typescript
// handlers/lending-handlers.ts
export function setupLendingHandlers(bot: Bot<BotContext>): void
```

**Purpose:** Token lending and position management.

**Steps:**
1. Token selection
2. Amount input
3. Confirmation
4. Position creation

**Features:**
- Token lending
- APY display
- Position management
- Earnings calculation

### Referral System

```typescript
// handlers/referral-handlers.ts
export function setupReferralHandlers(bot: Bot<BotContext>): void
```

**Purpose:** Referral code management and statistics.

**Features:**
- Referral code generation
- Code sharing
- Statistics tracking
- Reward claiming

## 🎨 UI Components

### Keyboard Builders

```typescript
// ui/keyboards.ts
export class KeyboardBuilder {
  static createMainMenu(): InlineKeyboard
  static createBackKeyboard(callback: string): InlineKeyboard
  static createConfirmationKeyboard(): InlineKeyboard
  static createTokenKeyboard(tokens: TokenInfo[]): InlineKeyboard
  static createAmountKeyboard(): InlineKeyboard
}
```

**Purpose:** Creates reusable inline keyboards.

**Features:**
- Main menu keyboard
- Navigation keyboards
- Confirmation keyboards
- Token selection keyboards
- Amount input keyboards

### Menu Creators

```typescript
// ui/menus.ts
export class MenuBuilder {
  static createMainMenu(): MenuData
  static createTradingMenu(): MenuData
  static createEarningMenu(): MenuData
  static createInformationMenu(): MenuData
  static createAccountMenu(): MenuData
}
```

**Purpose:** Creates consistent menu layouts.

**Features:**
- Main menu creation
- Submenu creation
- Consistent styling
- Navigation integration

### Message Formatters

```typescript
// ui/formatters.ts
export class MessageBuilder {
  static formatSwapMessage(swap: SwapData): string
  static formatLendingMessage(lending: LendingData): string
  static formatReferralMessage(stats: ReferralStats): string
  static formatError(error: Error): string
  static formatSuccess(message: string): string
}
```

**Purpose:** Formats messages consistently.

**Features:**
- Swap confirmation messages
- Lending information messages
- Referral statistics messages
- Error messages
- Success messages

## 🔌 Services

### Jupiter Service

```typescript
// services/jupiter/index.ts
export class JupiterService {
  async getTokens(): Promise<TokenInfo[]>
  async getQuote(inputToken: string, outputToken: string, amount: string): Promise<QuoteData>
  async executeSwap(swapData: SwapData): Promise<SwapResult>
  async getTokenPrice(token: string): Promise<number>
}
```

**Purpose:** Integrates with Jupiter API for token operations.

**Features:**
- Token information retrieval
- Swap quote generation
- Swap execution
- Price data fetching

### Privy Service

```typescript
// services/privy.ts
export class PrivyService {
  async getWallet(userId: string): Promise<WalletInfo>
  async signTransaction(transaction: Transaction): Promise<SignedTransaction>
  async verifySignature(signature: string): Promise<boolean>
}
```

**Purpose:** Handles wallet operations through Privy.

**Features:**
- Wallet retrieval
- Transaction signing
- Signature verification

### Redis Service

```typescript
// services/redis/index.ts
export class RedisService {
  async connect(): Promise<void>
  async disconnect(): Promise<void>
  async get(key: string): Promise<string | null>
  async set(key: string, value: string, ttl?: number): Promise<void>
  async del(key: string): Promise<void>
}
```

**Purpose:** Manages Redis operations.

**Features:**
- Connection management
- Key-value operations
- TTL support
- Session storage

## 🗄️ Database

### Database Schema

```typescript
// database/schema.ts
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  telegramId: bigint('telegram_id', { mode: 'number' }).notNull().unique(),
  username: varchar('username', { length: 255 }),
  firstName: varchar('first_name', { length: 255 }).notNull(),
  walletAddress: varchar('wallet_address', { length: 255 }),
  privyId: varchar('privy_id', { length: 255 }),
  referralCode: varchar('referral_code', { length: 255 }).unique(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
})

export const tokenMetadata = pgTable('token_metadata', {
  id: serial('id').primaryKey(),
  address: varchar('address', { length: 255 }).notNull().unique(),
  symbol: varchar('symbol', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  decimals: integer('decimals').notNull(),
  price: decimal('price', { precision: 20, scale: 8 }),
  updatedAt: timestamp('updated_at').defaultNow()
})

export const swapEvents = pgTable('swap_events', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  inputToken: varchar('input_token', { length: 255 }).notNull(),
  outputToken: varchar('output_token', { length: 255 }).notNull(),
  inputAmount: decimal('input_amount', { precision: 20, scale: 8 }).notNull(),
  outputAmount: decimal('output_amount', { precision: 20, scale: 8 }).notNull(),
  price: decimal('price', { precision: 20, scale: 8 }),
  slippage: decimal('slippage', { precision: 5, scale: 2 }),
  transactionHash: varchar('transaction_hash', { length: 255 }),
  status: varchar('status', { length: 50 }).notNull(),
  createdAt: timestamp('created_at').defaultNow()
})
```

### Repositories

```typescript
// database/repositories/users.ts
export class UserRepository {
  async create(userData: CreateUserData): Promise<User>
  async findById(id: number): Promise<User | null>
  async findByTelegramId(telegramId: number): Promise<User | null>
  async update(id: number, userData: UpdateUserData): Promise<User>
  async delete(id: number): Promise<void>
}

// database/repositories/swaps.ts
export class SwapRepository {
  async create(swapData: CreateSwapData): Promise<SwapEvent>
  async findByUserId(userId: number): Promise<SwapEvent[]>
  async findByTransactionHash(hash: string): Promise<SwapEvent | null>
  async updateStatus(id: number, status: string): Promise<void>
}
```

## 📊 Types

### Core Types

```typescript
// types/index.ts
export interface UserInfo {
  id: number
  telegramId: number
  username?: string
  firstName: string
  walletAddress?: string
  privyId?: string
  referralCode?: string
}

export interface WalletInfo {
  address: string
  privyId: string
  balance?: number
  tokens?: TokenBalance[]
}

export interface TokenInfo {
  address: string
  symbol: string
  name: string
  decimals: number
  price?: number
  logoURI?: string
}

export interface SwapData {
  inputToken: TokenInfo
  outputToken: TokenInfo
  inputAmount: string
  outputAmount: string
  price: number
  slippage: number
  transactionHash?: string
  status: 'pending' | 'completed' | 'failed'
}

export interface LendingData {
  token: TokenInfo
  amount: string
  apy: number
  positionId: string
  status: 'active' | 'closed'
  createdAt: Date
}

export interface ReferralStats {
  totalReferrals: number
  totalVolume: number
  totalRewards: number
  activeReferrals: number
}
```

### API Response Types

```typescript
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface QuoteResponse {
  inputAmount: string
  outputAmount: string
  price: number
  slippage: number
  route: RouteStep[]
}

export interface SwapResponse {
  transactionHash: string
  status: string
  gasUsed: string
  blockNumber: number
}
```

## 🛠️ Utilities

### Validation Utilities

```typescript
// utils/validation.ts
export class ValidationUtils {
  static isValidAmount(amount: string): boolean
  static isValidTokenAddress(address: string): boolean
  static isValidSlippage(slippage: number): boolean
  static sanitizeInput(input: string): string
}
```

### Formatting Utilities

```typescript
// utils/formatting.ts
export class FormattingUtils {
  static formatNumber(number: number, decimals: number = 2): string
  static formatCurrency(amount: number, currency: string = 'USD'): string
  static formatPercentage(value: number, decimals: number = 2): string
  static formatAddress(address: string, length: number = 8): string
}
```

### Crypto Utilities

```typescript
// utils/crypto.ts
export class CryptoUtils {
  static generateReferralCode(): string
  static validateSignature(message: string, signature: string, address: string): boolean
  static hashData(data: string): string
  static generateNonce(): string
}
```

## 🔧 Configuration

### Environment Variables

```typescript
// config.ts
export const config = {
  BOT_TELEGRAM_KEY: process.env.BOT_TELEGRAM_KEY!,
  DATABASE_URL: process.env.DATABASE_URL!,
  REDIS_URL: process.env.REDIS_URL!,
  PRIVY_APP_ID: process.env.PRIVY_APP_ID!,
  PRIVY_APP_SECRET: process.env.PRIVY_APP_SECRET!,
  JUPITER_API_URL: process.env.JUPITER_API_URL || 'https://quote-api.jup.ag',
  NODE_ENV: process.env.NODE_ENV || 'development'
}
```

### Database Configuration

```typescript
// database/index.ts
export const database = drizzle(pool, {
  schema: {
    users,
    tokenMetadata,
    swapEvents,
    lendingEvents,
    referralStats
  }
})
```

### Redis Configuration

```typescript
// services/redis/index.ts
export const redisService = new Redis(process.env.REDIS_URL!, {
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  maxRetriesPerRequest: null
})
```

## 📝 Error Handling

### Error Types

```typescript
export class BotError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message)
    this.name = 'BotError'
  }
}

export class ValidationError extends BotError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR', 400)
  }
}

export class DatabaseError extends BotError {
  constructor(message: string) {
    super(message, 'DATABASE_ERROR', 500)
  }
}

export class ExternalServiceError extends BotError {
  constructor(message: string) {
    super(message, 'EXTERNAL_SERVICE_ERROR', 502)
  }
}
```

### Error Handling Patterns

```typescript
// Error handling in handlers
try {
  await processRequest(ctx)
} catch (error) {
  if (error instanceof ValidationError) {
    await ctx.reply('❌ Invalid input. Please check your data and try again.')
  } else if (error instanceof DatabaseError) {
    await ctx.reply('❌ Database error. Please try again later.')
  } else {
    await ctx.reply('❌ An unexpected error occurred. Please try again.')
  }
  
  console.error('Handler error:', error)
}
```

## 🚀 Performance Optimization

### Caching Strategies

```typescript
// Caching token metadata
const CACHE_TTL = 300000 // 5 minutes
const tokenCache = new Map<string, { data: TokenInfo, timestamp: number }>()

export async function getTokenInfo(address: string): Promise<TokenInfo> {
  const cached = tokenCache.get(address)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data
  }
  
  const token = await fetchTokenFromAPI(address)
  tokenCache.set(address, { data: token, timestamp: Date.now() })
  return token
}
```

### Database Optimization

```typescript
// Optimized queries with proper indexing
export async function getRecentSwaps(userId: number, limit: number = 10): Promise<SwapEvent[]> {
  return await database
    .select()
    .from(swapEvents)
    .where(eq(swapEvents.userId, userId))
    .orderBy(desc(swapEvents.createdAt))
    .limit(limit)
}
```

---

This API reference provides comprehensive documentation for all components in the grammY bot. Use this as a reference when developing new features or maintaining existing functionality.