import { SessionData } from './grammy-context'

// Session store interface for Redis implementation
export interface SessionStore {
  get(key: string): Promise<SessionData | undefined>
  set(key: string, session: SessionData, ttl?: number): Promise<void>
  delete(key: string): Promise<void>
  clear(): Promise<void>
  exists(key: string): Promise<boolean>
  extend(key: string, ttl?: number): Promise<void>
  getKeys(pattern?: string): Promise<string[]>
  getSessionCount(): Promise<number>
}

// Session configuration
export interface SessionConfig {
  ttl: number
  keyPrefix: string
  autoExtend: boolean
}

// Session statistics
export interface SessionStats {
  totalSessions: number
  activeSessions: number
  expiredSessions: number
  averageSessionDuration: number
}

// Session validation result
export interface SessionValidationResult {
  valid: boolean
  reason?: string
  session?: SessionData
}

// Session cleanup options
export interface SessionCleanupOptions {
  maxAge: number
  batchSize: number
  dryRun: boolean
}
