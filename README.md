# Signalor Telegram Bot

A modern Telegram bot built with grammY, featuring advanced trading capabilities, DeFi integrations, and a scalable architecture using inline keyboards, handlers, and Redis sessions.

## 🏗️ Architecture Overview

This bot leverages grammY's modern features to provide a robust, maintainable, and scalable architecture:

- **Inline Keyboards**: Interactive navigation throughout the bot
- **Handlers**: Modular request processing and user flows
- **Sessions**: Redis-based user session persistence
- **Middleware**: Composable request processing pipeline
- **Type Safety**: Full TypeScript integration with extended context
- **Database**: PostgreSQL with Drizzle ORM for data persistence

## 📚 grammY Concepts

### Context Extension

grammY allows extending the context object with custom properties. Our bot extends the base `Context` with:

```typescript
interface BotContext extends Context, SessionFlavor<SessionData> {
  db: typeof database
  wallet?: {
    address: string
    privyId: string
  }
  user?: {
    id: number
    username?: string
    firstName: string
  }
  referralCode?: string
  rateLimit?: {
    limit: number
    remaining: number
    resetTime: number
  }
}
```

### Sessions

Sessions provide state persistence across user interactions:

```typescript
interface SessionData {
  user?: UserInfo
  wallet?: WalletInfo
  referralCode?: string
  currentConversation?: {
    type: 'swap' | 'limit-order' | 'dca' | 'lending'
    step: number
    data: any
  }
  currentMenu?: string
  menuHistory?: string[]
  lastActivity?: Date
}
```

### Inline Keyboard Navigation

The bot uses inline keyboards for all interactions:

- **Main Menu**: Trading, Earning, Information, Account
- **Submenus**: Specific functionality within each category
- **Handlers**: Modular request processing and user flows
- **Actions**: Button-based interactions throughout

### Middleware Pipeline

The bot uses grammY's composable middleware system:

```typescript
bot.use(
  loggingMiddleware,      // 1. Log requests
  session({...}),         // 2. Setup sessions
  rateLimitMiddleware,    // 3. Rate limiting
  walletMiddleware,       // 4. Wallet injection
  referralMiddleware      // 5. Referral tracking
)
```

## 🚀 Project Structure

```
src/
├── index.ts                    # Hono server + webhook endpoint
├── bot/
│   └── grammy-bot.ts           # grammY bot initialization
├── database/
│   ├── index.ts                # DB connection
│   ├── schema.ts               # Drizzle schema
│   ├── migrations/             # Migration files
│   └── repositories/           # Data access layer
├── middleware/
│   ├── grammy-session.ts       # Session middleware
│   ├── rateLimit.ts            # Rate limiting
│   ├── wallet.ts               # Wallet injection
│   ├── referral.ts             # Referral tracking
│   ├── logging.ts              # Request logging
│   └── errorHandler.ts         # Global error handling
├── menus/
│   └── index.ts                # Main menu handlers
├── commands/
│   └── index.ts                # Command handlers
├── handlers/
│   └── info-handlers.ts        # Information display handlers
├── ui/                         # UI components
│   ├── keyboards.ts            # Keyboard builders
│   ├── menus.ts                # Menu creators
│   └── formatters.ts           # Message formatters
├── services/                   # External services
│   ├── jupiter/                # Jupiter API integration
│   ├── privy/                  # Privy wallet service
│   └── redis/                  # Redis client
├── types/                      # TypeScript types
│   ├── grammy-context.ts       # grammY context types
│   └── index.ts                # Type exports
└── utils/                      # Utility functions
```

## 🛠️ Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Bun package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd grammy_bot
   ```

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Database setup**
   ```bash
   # Run migrations
   bun run db:migrate
   
   # Seed initial data
   bun run db:seed
   ```

5. **Start development server**
   ```bash
   bun run dev
   ```

## 🎯 Core Features

### Trading Features

- **Token Swapping**: Instant token-to-token swaps via Jupiter API
- **DCA Strategies**: Dollar-cost averaging with customizable frequencies (Coming Soon)
- **Limit Orders**: Price-targeted order execution (Coming Soon)
- **Portfolio Management**: View holdings and transaction history

### DeFi Integration

- **Lending**: Earn interest on token deposits
- **Referral System**: Invite friends and earn rewards
- **Multi-Protocol Support**: Integration with various DeFi protocols

### User Experience

- **Inline Keyboard Navigation**: Interactive buttons throughout
- **Conversation Flows**: Step-by-step guided conversations
- **Session Persistence**: Maintain state across interactions
- **Error Recovery**: Graceful error handling and recovery

## 🔧 Development Guide

### Creating New Handlers

1. **Create handler file**
   ```typescript
   // src/handlers/my-handlers.ts
   import { Bot, InlineKeyboard } from 'grammy'
   import { BotContext } from '../types/grammy-context'
   
   export function setupMyHandlers(bot: Bot<BotContext>): void {
     // Start handler
     bot.callbackQuery('my:start', async (ctx) => {
       await startMyHandler(ctx)
     })
     
     // Handler steps
     bot.callbackQuery('my:step1', async (ctx) => {
       await handleStep1(ctx)
     })
   }
   
   async function startMyHandler(ctx: BotContext): Promise<void> {
     // Show handler content
     const keyboard = new InlineKeyboard()
       .text('Option 1', 'my:option1')
       .text('Option 2', 'my:option2')
     
     await ctx.editMessageText('My Handler', {
       reply_markup: keyboard
     })
   }
   ```

2. **Register handler**
   ```typescript
   // src/menus/index.ts
   import { setupMyHandlers } from '../handlers/my-handlers'
   
   export function setupMenuHandlers(bot: Bot<BotContext>): void {
     setupMyHandlers(bot)
   }
   ```

3. **Add navigation**
   ```typescript
   // src/menus/index.ts
   .text('My Feature', 'my:start')
   ```

### Creating New Menu Handlers

1. **Create handler file**
   ```typescript
   // src/handlers/my-handlers.ts
   import { Bot, InlineKeyboard } from 'grammy'
   import { BotContext } from '../types/grammy-context'
   
   export function setupMyHandlers(bot: Bot<BotContext>): void {
     bot.callbackQuery('my:action', async (ctx) => {
       await handleMyAction(ctx)
     })
   }
   
   async function handleMyAction(ctx: BotContext): Promise<void> {
     const keyboard = new InlineKeyboard()
       .text('Option 1', 'my:option1')
       .text('Option 2', 'my:option2')
     
     await ctx.editMessageText('My Action', {
       reply_markup: keyboard
     })
   }
   ```

2. **Register handlers**
   ```typescript
   // src/menus/index.ts
   import { setupMyHandlers } from '../handlers/my-handlers'
   
   export function setupMenuHandlers(bot: Bot<BotContext>): void {
     setupMyHandlers(bot)
   }
   ```

### Creating UI Components

1. **Keyboard builders**
   ```typescript
   // src/ui/keyboards.ts
   export class MyKeyboardBuilder {
     static createMyKeyboard(): InlineKeyboard {
       return new InlineKeyboard()
         .text('Option 1', 'my:option1')
         .text('Option 2', 'my:option2')
     }
   }
   ```

2. **Menu creators**
   ```typescript
   // src/ui/menus.ts
   export class MyMenu {
     static create(): { text: string; reply_markup: InlineKeyboard } {
       return {
         text: 'My Menu\nDescription here',
         reply_markup: MyKeyboardBuilder.createMyKeyboard()
       }
     }
   }
   ```

## 🗄️ Database Schema

### Core Tables

- **`users`**: User profiles and wallet information
- **`token_metadata`**: Jupiter token cache with prices
- **`swap_events`**: Swap transaction records
- **`dca_events`**: DCA strategy records
- **`limit_order_events`**: Limit order records
- **`lending_events`**: Lending position records
- **`referral_stats`**: Referral statistics

### Key Relationships

- Users have many events (swaps, DCA, etc.)
- Events reference token metadata
- Referral stats linked to users
- All events track wallet addresses

## 🔌 External Services

### Jupiter API

- **Token Information**: Price data, metadata, and search
- **Swap Quotes**: Real-time swap pricing and execution
- **DCA Strategies**: Recurring order management
- **Limit Orders**: Price-targeted order creation

### Privy

- **Wallet Management**: User wallet creation and retrieval
- **Transaction Signing**: Secure transaction signing
- **Account Recovery**: Social recovery mechanisms

### Redis

- **Session Storage**: User session persistence
- **Rate Limiting**: Request rate limiting
- **Caching**: Token metadata and price caching

## 🧪 Testing

### Unit Tests

```typescript
// tests/unit/myComponent.test.ts
import { describe, it, expect } from 'bun:test'
import { MyComponent } from '../src/components/MyComponent'

describe('MyComponent', () => {
  it('should work correctly', () => {
    const result = MyComponent.doSomething()
    expect(result).toBe('expected')
  })
})
```

### Integration Tests

```typescript
// tests/integration/conversation.test.ts
import { describe, it, expect } from 'bun:test'
import { grammyBot } from '../src/bot/grammy-bot'

describe('Conversation Integration', () => {
  it('should complete conversation flow', async () => {
    // Test conversation flow
  })
})
```

## 📖 Documentation

- **[Architecture Guide](docs/ARCHITECTURE.md)**: System overview and component interactions
- **[Development Guide](docs/DEVELOPMENT.md)**: Step-by-step development instructions
- **[API Reference](docs/API_REFERENCE.md)**: Complete API documentation

## 🚀 Deployment

### Environment Configuration

```bash
# Production environment
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
BOT_TELEGRAM_KEY=...
PRIVY_APP_ID=...
PRIVY_APP_SECRET=...
```

### Database Migrations

```bash
# Run migrations
bun run db:migrate

# Rollback if needed
bun run db:rollback
```

### Health Checks

```typescript
// Health check endpoint
app.get('/health', async (c) => {
  const dbHealth = await checkDatabase()
  const redisHealth = await checkRedis()
  
  return c.json({
    status: 'ok',
    database: dbHealth,
    redis: redisHealth
  })
})
```

## 🤝 Contributing

### Code Style

- Use TypeScript strict mode
- Follow existing patterns and conventions
- Write comprehensive comments
- Use descriptive variable and function names

### Pull Request Process

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Update documentation
6. Submit a pull request

### Development Workflow

1. **Create feature branch**
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make changes**
   - Follow the established patterns
   - Add tests for new functionality
   - Update documentation

3. **Test locally**
   ```bash
   bun run test
   bun run dev
   ```

4. **Submit PR**
   - Clear description of changes
   - Reference any related issues
   - Ensure all tests pass

## 📊 Performance

### Optimization Strategies

- **Caching**: Redis-based caching for expensive operations
- **Database**: Optimized queries with proper indexing
- **Middleware**: Efficient middleware composition
- **Sessions**: TTL-based session cleanup

### Monitoring

- **Response Times**: Track middleware and handler performance
- **Error Rates**: Monitor error frequency and types
- **User Engagement**: Track user interaction patterns
- **Database Performance**: Query execution times

## 🔒 Security

### Input Validation

- Type-safe context throughout
- Input sanitization
- Amount validation
- Token symbol validation

### State Security

- User isolation in Redis keys
- State validation on retrieval
- Secure token handling
- Session timeout management

### API Security

- Rate limiting per user
- Wallet signature verification
- Secure external API calls
- Error information sanitization

## 📈 Roadmap

### Planned Features

- **Microservices Architecture**: Event-driven design
- **Enhanced Caching**: More aggressive caching strategies
- **Real-time Notifications**: WebSocket-based updates
- **Advanced Analytics**: User behavior insights
- **Multi-language Support**: Internationalization

### Performance Improvements

- **Database Optimization**: Query performance tuning
- **Caching Enhancement**: More intelligent caching
- **CDN Integration**: Static asset delivery
- **Horizontal Scaling**: Multi-instance deployment

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [grammY](https://grammy.dev/) - Modern Telegram Bot API framework
- [Jupiter API](https://jup.ag/) - Solana DEX aggregator
- [Privy](https://privy.io/) - Wallet infrastructure
- [Drizzle ORM](https://orm.drizzle.team/) - TypeScript ORM
- [Hono](https://hono.dev/) - Web framework

---

**Built with ❤️ using grammY and modern web technologies**