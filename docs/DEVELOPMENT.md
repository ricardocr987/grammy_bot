# Development Guide - grammY Bot

This guide provides comprehensive instructions for developing and extending the Signalor Bot built with grammY.

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+**: Required for modern JavaScript features
- **Bun**: Fast JavaScript runtime and package manager
- **PostgreSQL 14+**: Database for data persistence
- **Redis 6+**: Session storage and caching
- **Git**: Version control

### Development Environment Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd grammy_bot
   ```

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Environment configuration**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Database setup**
   ```bash
   # Start PostgreSQL and Redis
   docker-compose up -d postgres redis
   
   # Run migrations
   bun run db:migrate
   
   # Seed initial data
   bun run db:seed
   ```

5. **Start development server**
   ```bash
   bun run dev
   ```

## 🏗️ Project Structure

### Core Directories

```
src/
├── bot/                    # Bot initialization and setup
├── middleware/             # Request processing middleware
├── menus/                  # Menu system and navigation
├── commands/               # Simple command handlers
├── handlers/               # Specific functionality handlers and conversations
├── ui/                     # User interface components
├── services/               # External service integrations
├── database/               # Database layer and repositories
├── types/                  # TypeScript type definitions
└── utils/                  # Utility functions
```

### File Naming Conventions

- **Files**: `kebab-case.ts` (e.g., `swap-handlers.ts`)
- **Classes**: `PascalCase` (e.g., `SwapHandlers`)
- **Functions**: `camelCase` (e.g., `handleSwap`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `MAX_RETRIES`)
- **Interfaces**: `PascalCase` (e.g., `BotContext`)

## 🎯 Development Patterns

### 1. **grammY Context Extension**

Always extend the grammY context with proper typing:

```typescript
// types/grammy-context.ts
import { Context, SessionFlavor } from 'grammy'
import { SessionData } from './session'

export interface BotContext extends Context, SessionFlavor<SessionData> {
  db: typeof database
  wallet?: WalletInfo
  user?: UserInfo
  referralCode?: string
  rateLimit?: RateLimitInfo
}
```

### 2. **Middleware Pattern**

Create reusable middleware functions:

```typescript
// middleware/my-middleware.ts
import { BotContext } from '../types/grammy-context'

export async function myMiddleware(ctx: BotContext, next: () => Promise<void>) {
  // Pre-processing
  console.log('Before handler')
  
  try {
    await next()
    // Post-processing
    console.log('After handler')
  } catch (error) {
    // Error handling
    console.error('Handler error:', error)
    throw error
  }
}
```

### 3. **Handler Pattern**

Organize handlers by functionality:

```typescript
// handlers/my-handlers.ts
import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'

export function setupMyHandlers(bot: Bot<BotContext>): void {
  // Callback query handlers
  bot.callbackQuery('my:action', async (ctx) => {
    await handleMyAction(ctx)
  })
  
  // Message handlers
  bot.message('text', async (ctx) => {
    await handleTextMessage(ctx)
  })
}

async function handleMyAction(ctx: BotContext): Promise<void> {
  // Handler implementation
}
```

### 4. **Conversation Pattern**

Implement multi-step flows:

```typescript
// handlers/my-conversation.ts
import { Bot, InlineKeyboard } from 'grammy'
import { BotContext } from '../types/grammy-context'

export function setupMyConversation(bot: Bot<BotContext>): void {
  // Start conversation
  bot.callbackQuery('my:start', async (ctx) => {
    await startMyConversation(ctx)
  })
  
  // Conversation steps
  bot.callbackQuery('my:step1', async (ctx) => {
    await handleStep1(ctx)
  })
  
  bot.callbackQuery('my:step2', async (ctx) => {
    await handleStep2(ctx)
  })
}

async function startMyConversation(ctx: BotContext): Promise<void> {
  ctx.session.currentConversation = {
    type: 'my-conversation',
    step: 1,
    data: {}
  }
  
  const keyboard = new InlineKeyboard()
    .text('Next Step', 'my:step1')
    .text('Cancel', 'my:cancel')
  
  await ctx.editMessageText('Welcome to My Conversation!', {
    reply_markup: keyboard
  })
}
```

## 🛠️ Creating New Features

### 1. **Adding a New Menu**

1. **Create menu handler**
   ```typescript
   // menus/my-menu.ts
   import { Bot, InlineKeyboard } from 'grammy'
   import { BotContext } from '../types/grammy-context'
   
   export function setupMyMenu(bot: Bot<BotContext>): void {
     bot.callbackQuery('menu:my-menu', async (ctx) => {
       await showMyMenu(ctx)
     })
   }
   
   async function showMyMenu(ctx: BotContext): Promise<void> {
     const keyboard = new InlineKeyboard()
       .text('Option 1', 'my:option1')
       .text('Option 2', 'my:option2')
       .row()
       .text('Back', 'menu:main')
   
     await ctx.editMessageText('My Menu', {
       reply_markup: keyboard
     })
   }
   ```

2. **Register menu**
   ```typescript
   // menus/index.ts
   import { setupMyMenu } from './my-menu'
   
   export function setupMenuHandlers(bot: Bot<BotContext>): void {
     setupMyMenu(bot)
   }
   ```

3. **Add to main menu**
   ```typescript
   // menus/index.ts
   const mainMenuKeyboard = new InlineKeyboard()
     .text('Trading', 'menu:trading')
     .text('Earning', 'menu:earning')
     .text('Information', 'menu:information')
     .text('My Menu', 'menu:my-menu') // Add your menu
   ```

### 2. **Adding a New Conversation**

1. **Create conversation handler file**
   ```typescript
   // handlers/my-conversation.ts
   import { Bot, InlineKeyboard } from 'grammy'
   import { BotContext } from '../types/grammy-context'
   
   export function setupMyConversation(bot: Bot<BotContext>): void {
     // Start conversation
     bot.callbackQuery('conversation:my-conversation', async (ctx) => {
       await startMyConversation(ctx)
     })
     
     // Conversation steps
     bot.callbackQuery('my:step1', async (ctx) => {
       await handleStep1(ctx)
     })
     
     bot.callbackQuery('my:step2', async (ctx) => {
       await handleStep2(ctx)
     })
     
     // Cancel conversation
     bot.callbackQuery('my:cancel', async (ctx) => {
       await cancelConversation(ctx)
     })
   }
   
   async function startMyConversation(ctx: BotContext): Promise<void> {
     ctx.session.currentConversation = {
       type: 'my-conversation',
       step: 1,
       data: {}
     }
     
     await showStep1(ctx)
   }
   
   async function showStep1(ctx: BotContext): Promise<void> {
     const keyboard = new InlineKeyboard()
       .text('Option A', 'my:step1:optionA')
       .text('Option B', 'my:step1:optionB')
       .row()
       .text('Cancel', 'my:cancel')
   
     await ctx.editMessageText('Step 1: Choose an option', {
       reply_markup: keyboard
     })
   }
   
   async function handleStep1(ctx: BotContext): Promise<void> {
     const option = ctx.callbackQuery.data.split(':')[2]
     ctx.session.currentConversation!.data.option1 = option
     ctx.session.currentConversation!.step = 2
     
     await showStep2(ctx)
   }
   
   async function showStep2(ctx: BotContext): Promise<void> {
     const keyboard = new InlineKeyboard()
       .text('Confirm', 'my:step2:confirm')
       .text('Back', 'my:step1')
       .row()
       .text('Cancel', 'my:cancel')
   
     await ctx.editMessageText('Step 2: Confirm your choice', {
       reply_markup: keyboard
     })
   }
   
   async function handleStep2(ctx: BotContext): Promise<void> {
     const action = ctx.callbackQuery.data.split(':')[2]
     
     if (action === 'confirm') {
       await completeConversation(ctx)
     } else if (action === 'back') {
       await showStep1(ctx)
     }
   }
   
   async function completeConversation(ctx: BotContext): Promise<void> {
     const data = ctx.session.currentConversation!.data
     
     // Process conversation data
     await processConversationData(ctx, data)
     
     // Clear conversation state
     delete ctx.session.currentConversation
     
     // Return to main menu
     await showMainMenu(ctx)
   }
   
   async function cancelConversation(ctx: BotContext): Promise<void> {
     // Clear conversation state
     delete ctx.session.currentConversation
     
     // Return to main menu
     await showMainMenu(ctx)
   }
   ```

2. **Register conversation handler**
   ```typescript
   // handlers/index.ts
   import { setupMyConversation } from './my-conversation'
   
   export function setupConversationHandlers(bot: Bot<BotContext>): void {
     setupMyConversation(bot)
   }
   ```

### 3. **Adding a New Service**

1. **Create service file**
   ```typescript
   // services/my-service.ts
   export class MyService {
     private apiKey: string
   
     constructor(apiKey: string) {
       this.apiKey = apiKey
     }
   
     async getData(id: string): Promise<MyData> {
       // Service implementation
     }
   
     async processData(data: MyData): Promise<ProcessedData> {
       // Processing logic
     }
   }
   
   export const myService = new MyService(process.env.MY_API_KEY!)
   ```

2. **Add to context**
   ```typescript
   // types/grammy-context.ts
   import { myService } from '../services/my-service'
   
   export interface BotContext extends Context, SessionFlavor<SessionData> {
     // ... existing properties
     myService: typeof myService
   }
   ```

3. **Inject in middleware**
   ```typescript
   // middleware/my-service.ts
   import { BotContext } from '../types/grammy-context'
   import { myService } from '../services/my-service'
   
   export async function myServiceMiddleware(ctx: BotContext, next: () => Promise<void>) {
     ctx.myService = myService
     await next()
   }
   ```

## 🎨 UI Components

### 1. **Keyboard Builders**

Create reusable keyboard components:

```typescript
// ui/keyboards.ts
import { InlineKeyboard } from 'grammy'

export class MyKeyboardBuilder {
  static createMainKeyboard(): InlineKeyboard {
    return new InlineKeyboard()
      .text('Option 1', 'my:option1')
      .text('Option 2', 'my:option2')
      .row()
      .text('Back', 'menu:main')
  }
  
  static createConfirmationKeyboard(): InlineKeyboard {
    return new InlineKeyboard()
      .text('✅ Confirm', 'my:confirm')
      .text('❌ Cancel', 'my:cancel')
  }
  
  static createNavigationKeyboard(backCallback: string): InlineKeyboard {
    return new InlineKeyboard()
      .text('⬅️ Back', backCallback)
      .text('🏠 Main Menu', 'menu:main')
  }
}
```

### 2. **Message Formatters**

Create consistent message formatting:

```typescript
// ui/formatters.ts
export class MessageFormatter {
  static formatSwapMessage(swap: SwapData): string {
    return `
🔄 *Swap Confirmation*

From: ${swap.inputToken.symbol} ${swap.inputAmount}
To: ${swap.outputToken.symbol} ${swap.outputAmount}
Rate: 1 ${swap.inputToken.symbol} = ${swap.rate} ${swap.outputToken.symbol}

💰 *Estimated Value*
${swap.inputToken.symbol}: $${swap.inputValue}
${swap.outputToken.symbol}: $${swap.outputValue}

⚠️ *Slippage Tolerance*: ${swap.slippage}%
    `.trim()
  }
  
  static formatError(error: Error): string {
    return `
❌ *Error*

${error.message}

Please try again or contact support if the problem persists.
    `.trim()
  }
}
```

### 3. **Menu Creators**

Create consistent menu layouts:

```typescript
// ui/menus.ts
import { InlineKeyboard } from 'grammy'
import { MyKeyboardBuilder } from './keyboards'

export class MyMenu {
  static createMainMenu(): { text: string; reply_markup: InlineKeyboard } {
    return {
      text: `
🏠 *Main Menu*

Welcome to Signalor Bot! Choose an option below:

• *Trading* - Swap tokens and manage orders
• *Earning* - Lend tokens and earn rewards
• *Information* - View your portfolio and history
• *Account* - Manage your account settings
      `.trim(),
      reply_markup: MyKeyboardBuilder.createMainKeyboard()
    }
  }
}
```

## 🗄️ Database Operations

### 1. **Repository Pattern**

Create repositories for data access:

```typescript
// database/repositories/my-repository.ts
import { database } from '../index'
import { myTable } from '../schema'

export class MyRepository {
  async create(data: Partial<MyData>): Promise<MyData> {
    const [result] = await database.insert(myTable).values(data).returning()
    return result
  }
  
  async findById(id: string): Promise<MyData | null> {
    const result = await database.select().from(myTable).where(eq(myTable.id, id)).limit(1)
    return result[0] || null
  }
  
  async update(id: string, data: Partial<MyData>): Promise<MyData> {
    const [result] = await database.update(myTable)
      .set(data)
      .where(eq(myTable.id, id))
      .returning()
    return result
  }
  
  async delete(id: string): Promise<void> {
    await database.delete(myTable).where(eq(myTable.id, id))
  }
}

export const myRepository = new MyRepository()
```

### 2. **Database Transactions**

Use transactions for complex operations:

```typescript
// services/my-service.ts
import { database } from '../database'
import { myRepository } from '../database/repositories/my-repository'

export class MyService {
  async processComplexOperation(data: ComplexData): Promise<void> {
    await database.transaction(async (tx) => {
      // Create main record
      const mainRecord = await myRepository.create(data.main)
      
      // Create related records
      for (const related of data.related) {
        await myRepository.create({
          ...related,
          mainId: mainRecord.id
        })
      }
      
      // Update status
      await myRepository.update(mainRecord.id, { status: 'completed' })
    })
  }
}
```

## 🧪 Testing

### 1. **Unit Tests**

Create unit tests for individual components:

```typescript
// tests/unit/my-service.test.ts
import { describe, it, expect, beforeEach } from 'bun:test'
import { MyService } from '../../src/services/my-service'

describe('MyService', () => {
  let service: MyService
  
  beforeEach(() => {
    service = new MyService('test-api-key')
  })
  
  it('should process data correctly', async () => {
    const input = { id: '1', value: 'test' }
    const result = await service.processData(input)
    
    expect(result).toBeDefined()
    expect(result.processed).toBe(true)
  })
})
```

### 2. **Integration Tests**

Create integration tests for complete flows:

```typescript
// tests/integration/conversation.test.ts
import { describe, it, expect } from 'bun:test'
import { grammyBot } from '../../src/bot/grammy-bot'

describe('Conversation Integration', () => {
  it('should complete conversation flow', async () => {
    // Test conversation flow
    const result = await testConversationFlow()
    expect(result.success).toBe(true)
  })
})
```

### 3. **Running Tests**

```bash
# Run all tests
bun test

# Run specific test file
bun test tests/unit/my-service.test.ts

# Run with coverage
bun test --coverage
```

## 🔧 Development Tools

### 1. **Code Formatting**

```bash
# Format code
bun run format

# Check formatting
bun run format:check
```

### 2. **Linting**

```bash
# Run linter
bun run lint

# Fix linting issues
bun run lint:fix
```

### 3. **Type Checking**

```bash
# Check types
bun run type-check
```

### 4. **Database Operations**

```bash
# Run migrations
bun run db:migrate

# Rollback migrations
bun run db:rollback

# Seed database
bun run db:seed
```

## 🚀 Deployment

### 1. **Environment Configuration**

```bash
# Production environment
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
BOT_TELEGRAM_KEY=...
```

### 2. **Build Process**

```bash
# Build for production
bun run build

# Start production server
bun run start
```

### 3. **Docker Deployment**

```bash
# Build Docker image
docker build -t grammy-bot .

# Run container
docker run -d --name grammy-bot grammy-bot
```

## 📝 Best Practices

### 1. **Code Organization**

- **Single Responsibility**: Each function should do one thing
- **DRY Principle**: Don't repeat yourself
- **Clear Naming**: Use descriptive names
- **Consistent Formatting**: Follow established patterns

### 2. **Error Handling**

- **Try-Catch Blocks**: Wrap risky operations
- **Error Logging**: Log errors with context
- **User-Friendly Messages**: Don't expose technical details
- **Graceful Degradation**: Handle failures gracefully

### 3. **Performance**

- **Async/Await**: Use non-blocking operations
- **Caching**: Cache expensive operations
- **Database Optimization**: Use efficient queries
- **Memory Management**: Avoid memory leaks

### 4. **Security**

- **Input Validation**: Validate all inputs
- **Type Safety**: Use TypeScript strict mode
- **Error Sanitization**: Don't expose sensitive information
- **Rate Limiting**: Prevent abuse

## 🐛 Debugging

### 1. **Logging**

```typescript
// Add logging to your code
console.log('Debug info:', { userId, action, data })
console.error('Error occurred:', error)
```

### 2. **Development Mode**

```bash
# Run in development mode with debug logging
DEBUG=* bun run dev
```

### 3. **Database Debugging**

```typescript
// Enable database query logging
const database = drizzle(pool, {
  logger: true
})
```

## 📚 Resources

### 1. **grammY Documentation**

- [grammY Guide](https://grammy.dev/guide)
- [API Reference](https://grammy.dev/api)
- [Examples](https://grammy.dev/examples)

### 2. **TypeScript**

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Advanced Types](https://www.typescriptlang.org/docs/handbook/2/types.html)

### 3. **Database**

- [Drizzle ORM](https://orm.drizzle.team/)
- [PostgreSQL](https://www.postgresql.org/docs/)

### 4. **Testing**

- [Bun Testing](https://bun.sh/docs/cli/test)
- [Testing Best Practices](https://testingjavascript.com/)

---

This development guide provides the foundation for building and maintaining the grammY bot. Follow these patterns and practices to ensure code quality, maintainability, and scalability.