import { Connection } from "@solana/web3.js";

const isDevelopment = process.env.NODE_ENV === 'development';

export const config = {
  BOT_TELEGRAM_KEY: process.env.BOT_TELEGRAM_KEY || '',
  TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET || '',
  WEBHOOK_URL: process.env.WEBHOOK_URL || '',

  JUPITER_API_KEY: process.env.JUPITER_API_KEY || '',
  RPC_ENDPOINT: process.env.RPC_ENDPOINT || '',
  HELIUS_API_KEY: process.env.HELIUS_API_KEY || '',
  RPC: new Connection(process.env.RPC_ENDPOINT || '', 'confirmed'),
  // Use localhost for development, container names for production
  DATABASE_URL: process.env.DATABASE_URL || (isDevelopment 
    ? 'postgresql://signalor:signalor_password@localhost:5432/signalor'
    : 'postgresql://signalor:signalor_password@postgres:5432/signalor'),
  REDIS_URL: process.env.REDIS_URL || (isDevelopment 
    ? 'redis://localhost:6379'
    : 'redis://redis:6379'),
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000'),
  // Privy configuration
  PRIVY_APP_ID: process.env.PRIVY_APP_ID || '',
  PRIVY_APP_SECRET: process.env.PRIVY_APP_SECRET || '',
  PRIVY_AUTHORIZATION_KEY_ID: process.env.PRIVY_AUTHORIZATION_KEY_ID || '',
  PRIVY_AUTH_ID: process.env.PRIVY_AUTH_ID || '',
};

const requiredEnvVariables = [
  'RPC_ENDPOINT',
  'HELIUS_API_KEY',
  'BOT_TELEGRAM_KEY',
  'TELEGRAM_WEBHOOK_SECRET',
  'DATABASE_URL',
  'PRIVY_APP_ID',
  'PRIVY_APP_SECRET',
  'PRIVY_AUTHORIZATION_KEY_ID',
  'PRIVY_AUTH_ID',
];

requiredEnvVariables.forEach((variable) => {
  if (!process.env[variable]) {
    throw new Error(`Missing required environment variable: ${variable}`);
  }
});

