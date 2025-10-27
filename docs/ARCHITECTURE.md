# Architecture Guide - grammY Bot

This document provides a comprehensive overview of the Signalor Bot architecture, built with grammY and designed for scalability, maintainability, and performance.

## 🏗️ System Overview

The bot is built using a modern, modular architecture that separates concerns and provides clear interfaces between components.

### Core Components

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Telegram      │    │   grammY Bot    │    │   Hono Server   │
│   Users         │◄──►│   Framework     │◄──►│   Webhook       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Middleware    │
                       │   Pipeline      │
                       └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
│   Handlers      │
│   & Conversations│
                       └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Services      │
                       │   & Database    │
                       └─────────────────┘
```

## 🎯 Design Principles

### 1. **Separation of Concerns**
- **Bot Logic**: Handled by grammY framework
- **Business Logic**: Isolated in service layers
- **Data Access**: Abstracted through repositories
- **UI Components**: Reusable and composable

### 2. **Type Safety**
- **Context Extension**: Custom grammY context types
- **Session Management**: Typed session data
- **Database Operations**: Type-safe with Drizzle ORM
- **API Responses**: Strongly typed interfaces

### 3. **Scalability**
- **Modular Architecture**: Easy to add new features
- **Middleware Pipeline**: Composable request processing
- **Session Management**: Redis-based for horizontal scaling
- **Database Optimization**: Efficient queries and indexing

### 4. **Maintainability**
- **Clear Structure**: Logical file organization
- **Documentation**: Comprehensive inline documentation
- **Error Handling**: Centralized error management
- **Testing**: Unit and integration test support

## 🔧 Core Architecture

### Bot Framework (grammY)

The bot is built on grammY, a modern Telegram Bot API framework that provides:

- **Type Safety**: Full TypeScript support
- **Middleware System**: Composable request processing
- **Session Management**: Built-in session support
- **Plugin System**: Extensible functionality
- **Performance**: Optimized for high throughput

```typescript
// Bot initialization
const bot = new Bot<BotContext>(BOT_TOKEN)

// Middleware setup
bot.use(session({...}))
bot.use(rateLimitMiddleware)
bot.use(walletMiddleware)
bot.use(referralMiddleware)

// Handler registration
setupMenuHandlers(bot)
setupConversationHandlers(bot)
setupCommands(bot)
```

### Context Extension

The bot extends grammY's context with custom properties:

```typescript
interface BotContext extends Context, SessionFlavor<SessionData> {
  db: typeof database
  wallet?: WalletInfo
  user?: UserInfo
  referralCode?: string
  rateLimit?: RateLimitInfo
}
```

### Session Management

Sessions are managed through grammY's built-in session system with Redis storage:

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

## 🗂️ Directory Structure

### `/src/bot/`
Contains the main bot initialization and configuration.

- **`grammy-bot.ts`**: Main bot instance with middleware setup

### `/src/middleware/`
Middleware functions for request processing.

- **`grammy-session.ts`**: Session middleware configuration
- **`logging.ts`**: Request/response logging
- **`rateLimit.ts`**: Rate limiting implementation
- **`wallet.ts`**: Wallet injection middleware
- **`referral.ts`**: Referral processing middleware
- **`errorHandler.ts`**: Global error handling

### `/src/menus/`
Main menu system and navigation handlers.

- **`index.ts`**: Main menu setup and navigation logic

### `/src/commands/`
Simple command handlers.

- **`index.ts`**: Command registration and handling

### `/src/handlers/`
Specific functionality handlers and multi-step conversations.

- **`info-handlers.ts`**: Information display handlers
- **`swap-handlers.ts`**: Token swapping conversation
- **`lending-handlers.ts`**: Lending functionality conversation
- **`referral-handlers.ts`**: Referral management conversation

### `/src/ui/`
User interface components.

- **`keyboards.ts`**: Inline keyboard builders
- **`menus.ts`**: Menu creators
- **`formatters.ts`**: Message formatters

### `/src/services/`
External service integrations.

- **`jupiter/`**: Jupiter API integration
- **`privy.ts`**: Privy wallet service
- **`redis/`**: Redis client and utilities

### `/src/database/`
Database layer with Drizzle ORM.

- **`index.ts`**: Database connection
- **`schema.ts`**: Database schema definitions
- **`repositories/`**: Data access layer

### `/src/types/`
TypeScript type definitions.

- **`grammy-context.ts`**: grammY context types
- **`index.ts`**: Type exports

## 🔄 Data Flow

### 1. **Request Processing**

```
User Message → Telegram → Webhook → Hono → grammY Bot
```

### 2. **Middleware Pipeline**

```
Request → Logging → Session → Rate Limit → Wallet → Referral → Handler
```

### 3. **Handler Execution**

```
Handler → Business Logic → Service Layer → Database → Response
```

### 4. **Response Generation**

```
Database → Service → Handler → UI Component → Telegram → User
```

## 🗄️ Database Architecture

### Repository Pattern

The database layer uses the repository pattern for clean separation:

```typescript
// Repository interface
interface Repository<T> {
  create(data: Partial<T>): Promise<T>
  findById(id: string): Promise<T | null>
  update(id: string, data: Partial<T>): Promise<T>
  delete(id: string): Promise<void>
}

// Implementation
class UserRepository implements Repository<User> {
  async create(data: Partial<User>): Promise<User> {
    // Database implementation
  }
}
```

### Schema Design

The database schema is designed for:

- **Performance**: Optimized indexes and queries
- **Scalability**: Horizontal partitioning support
- **Consistency**: ACID compliance
- **Flexibility**: Easy schema evolution

### Key Tables

- **`users`**: User profiles and authentication
- **`token_metadata`**: Token information and pricing
- **`swap_events`**: Swap transaction records
- **`lending_events`**: Lending position records
- **`referral_stats`**: Referral tracking and rewards

## 🔌 Service Integration

### Jupiter API

Integration with Jupiter for:

- **Token Information**: Metadata and pricing
- **Swap Quotes**: Real-time pricing
- **Transaction Execution**: Swap processing
- **DCA Strategies**: Recurring orders

### Privy

Wallet management through Privy:

- **Wallet Creation**: User wallet generation
- **Transaction Signing**: Secure signing
- **Account Recovery**: Social recovery
- **Multi-wallet Support**: Multiple addresses

### Redis

Caching and session management:

- **Session Storage**: User session persistence
- **Rate Limiting**: Request throttling
- **Caching**: Expensive operation caching
- **Pub/Sub**: Real-time notifications

## 🚀 Performance Considerations

### 1. **Caching Strategy**

- **Session Data**: Redis with TTL
- **Token Metadata**: In-memory with refresh
- **API Responses**: Redis with expiration
- **Database Queries**: Connection pooling

### 2. **Database Optimization**

- **Indexing**: Strategic index placement
- **Query Optimization**: Efficient query patterns
- **Connection Pooling**: Reuse database connections
- **Read Replicas**: Distribute read load

### 3. **Memory Management**

- **Session Cleanup**: Automatic TTL cleanup
- **Garbage Collection**: Optimized object lifecycle
- **Memory Monitoring**: Track memory usage
- **Resource Limits**: Prevent memory leaks

### 4. **Concurrency**

- **Async/Await**: Non-blocking operations
- **Promise Handling**: Proper error handling
- **Rate Limiting**: Prevent resource exhaustion
- **Queue Management**: Background task processing

## 🔒 Security Architecture

### 1. **Input Validation**

- **Type Safety**: TypeScript strict mode
- **Sanitization**: Input cleaning and validation
- **Amount Validation**: Numeric range checking
- **Token Verification**: Symbol and address validation

### 2. **Authentication**

- **Wallet Signing**: Cryptographic verification
- **Session Security**: Secure session keys
- **Rate Limiting**: Prevent abuse
- **Access Control**: User permission management

### 3. **Data Protection**

- **Encryption**: Sensitive data encryption
- **Secure Storage**: Database security
- **API Security**: Secure external calls
- **Error Handling**: Information disclosure prevention

### 4. **Monitoring**

- **Audit Logging**: Track all operations
- **Error Tracking**: Monitor and alert
- **Performance Monitoring**: Track metrics
- **Security Alerts**: Detect anomalies

## 📊 Monitoring and Observability

### 1. **Logging**

- **Structured Logging**: JSON format logs
- **Log Levels**: Debug, Info, Warn, Error
- **Context Information**: User and request context
- **Performance Metrics**: Response times and throughput

### 2. **Metrics**

- **Request Metrics**: Count, duration, errors
- **Database Metrics**: Query performance
- **Cache Metrics**: Hit rates and performance
- **Business Metrics**: User engagement and transactions

### 3. **Alerting**

- **Error Rates**: Alert on high error rates
- **Performance**: Alert on slow responses
- **Resource Usage**: Alert on high resource usage
- **Business Logic**: Alert on unusual patterns

### 4. **Health Checks**

- **Database Health**: Connection and query tests
- **Redis Health**: Connection and operation tests
- **External APIs**: Service availability checks
- **Bot Health**: Overall system health

## 🔄 Deployment Architecture

### 1. **Containerization**

- **Docker**: Containerized application
- **Multi-stage Builds**: Optimized image size
- **Health Checks**: Container health monitoring
- **Resource Limits**: CPU and memory limits

### 2. **Orchestration**

- **Docker Compose**: Local development
- **Kubernetes**: Production orchestration
- **Service Discovery**: Dynamic service location
- **Load Balancing**: Request distribution

### 3. **Scaling**

- **Horizontal Scaling**: Multiple bot instances
- **Database Scaling**: Read replicas and sharding
- **Cache Scaling**: Redis cluster
- **Load Balancing**: Request distribution

### 4. **CI/CD**

- **Automated Testing**: Unit and integration tests
- **Code Quality**: Linting and formatting
- **Security Scanning**: Vulnerability detection
- **Deployment**: Automated deployment pipeline

## 🧪 Testing Strategy

### 1. **Unit Tests**

- **Component Testing**: Individual function testing
- **Mocking**: External service mocking
- **Coverage**: Comprehensive test coverage
- **Fast Execution**: Quick feedback loop

### 2. **Integration Tests**

- **Service Integration**: Test service interactions
- **Database Testing**: Test database operations
- **API Testing**: Test external API calls
- **End-to-End**: Test complete workflows

### 3. **Performance Tests**

- **Load Testing**: High load scenarios
- **Stress Testing**: Resource exhaustion testing
- **Memory Testing**: Memory leak detection
- **Concurrency Testing**: Multi-user scenarios

### 4. **Security Tests**

- **Penetration Testing**: Security vulnerability testing
- **Input Validation**: Malicious input testing
- **Authentication Testing**: Security mechanism testing
- **Data Protection**: Data security testing

## 📈 Future Enhancements

### 1. **Microservices Architecture**

- **Service Decomposition**: Break into microservices
- **Event-Driven Design**: Asynchronous communication
- **API Gateway**: Centralized API management
- **Service Mesh**: Service-to-service communication

### 2. **Advanced Caching**

- **Multi-level Caching**: L1, L2, L3 cache layers
- **Cache Invalidation**: Smart cache updates
- **Distributed Caching**: Cross-service caching
- **Cache Warming**: Proactive cache population

### 3. **Real-time Features**

- **WebSocket Support**: Real-time communication
- **Push Notifications**: User notifications
- **Live Updates**: Real-time data updates
- **Event Streaming**: Real-time event processing

### 4. **Analytics and Insights**

- **User Analytics**: User behavior tracking
- **Performance Analytics**: System performance insights
- **Business Intelligence**: Business metrics and KPIs
- **Predictive Analytics**: Machine learning insights

---

This architecture provides a solid foundation for building a scalable, maintainable, and performant Telegram bot using grammY and modern web technologies.