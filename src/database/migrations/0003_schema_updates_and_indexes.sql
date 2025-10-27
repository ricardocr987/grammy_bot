-- Migration to add performance indexes and missing fields
-- This migration adds composite indexes for better query performance and missing fields

-- Add missing fields to dca_events table
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS deposit_signature TEXT;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS execution_signatures TEXT;

-- Add missing fields to limit_order_events table
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS order_key TEXT UNIQUE;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS deposit_signature TEXT;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS execution_signatures TEXT;

-- Update order_key to match the id for existing records (if needed)
UPDATE limit_order_events SET order_key = id::text WHERE order_key IS NULL;

-- Create composite indexes for better query performance

-- Swap events indexes
CREATE INDEX IF NOT EXISTS idx_swap_events_user_status_created ON swap_events(user_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_swap_events_user_created ON swap_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_swap_events_status_created ON swap_events(status, created_at);
CREATE INDEX IF NOT EXISTS idx_swap_events_token_pair ON swap_events(input_mint, output_mint);
CREATE INDEX IF NOT EXISTS idx_swap_events_request_id ON swap_events(request_id);

-- DCA events indexes
CREATE INDEX IF NOT EXISTS idx_dca_events_user_status ON dca_events(user_id, status);
CREATE INDEX IF NOT EXISTS idx_dca_events_user_created ON dca_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_dca_events_status_created ON dca_events(status, created_at);
CREATE INDEX IF NOT EXISTS idx_dca_events_token_pair ON dca_events(input_mint, output_mint);
CREATE INDEX IF NOT EXISTS idx_dca_events_recurring_type ON dca_events(recurring_type);
CREATE INDEX IF NOT EXISTS idx_dca_events_user_pubkey ON dca_events(user_pubkey);
CREATE INDEX IF NOT EXISTS idx_dca_events_request_id ON dca_events(request_id);

-- Limit order events indexes
CREATE INDEX IF NOT EXISTS idx_limit_order_events_user_status ON limit_order_events(user_id, status);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_user_created ON limit_order_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_status_created ON limit_order_events(status, created_at);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_token_pair ON limit_order_events(input_mint, output_mint);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_token_pair_price ON limit_order_events(input_mint, output_mint, trigger_price);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_status_price ON limit_order_events(status, trigger_price);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_maker ON limit_order_events(maker);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_expired_at ON limit_order_events(expired_at);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_request_id ON limit_order_events(request_id);

-- Lending events indexes
CREATE INDEX IF NOT EXISTS idx_lending_events_user_status ON lending_events(user_id, status);
CREATE INDEX IF NOT EXISTS idx_lending_events_user_created ON lending_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lending_events_status_created ON lending_events(status, created_at);
CREATE INDEX IF NOT EXISTS idx_lending_events_protocol ON lending_events(lending_protocol);
CREATE INDEX IF NOT EXISTS idx_lending_events_token_mint ON lending_events(token_mint);
CREATE INDEX IF NOT EXISTS idx_lending_events_position_id ON lending_events(position_id);

-- Token stats indexes
CREATE INDEX IF NOT EXISTS idx_token_stats_token_interval ON token_stats(mint_address, interval);
CREATE INDEX IF NOT EXISTS idx_token_stats_token_created ON token_stats(mint_address, created_at);
CREATE INDEX IF NOT EXISTS idx_token_stats_interval_created ON token_stats(interval, created_at);

-- Additional performance indexes for common query patterns

-- User activity queries
CREATE INDEX IF NOT EXISTS idx_swap_events_user_wallet ON swap_events(user_id, wallet_address);
CREATE INDEX IF NOT EXISTS idx_dca_events_user_wallet ON dca_events(user_id, wallet_address);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_user_wallet ON limit_order_events(user_id, wallet_address);
CREATE INDEX IF NOT EXISTS idx_lending_events_user_wallet ON lending_events(user_id, wallet_address);

-- Token metadata performance indexes
CREATE INDEX IF NOT EXISTS idx_token_metadata_symbol_name ON token_metadata(symbol, name);
CREATE INDEX IF NOT EXISTS idx_token_metadata_verified_liquidity ON token_metadata(is_verified, liquidity);
CREATE INDEX IF NOT EXISTS idx_token_metadata_organic_score ON token_metadata(organic_score DESC);

-- Date range queries with status
CREATE INDEX IF NOT EXISTS idx_swap_events_created_status ON swap_events(created_at DESC, status);
CREATE INDEX IF NOT EXISTS idx_dca_events_created_status ON dca_events(created_at DESC, status);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_created_status ON limit_order_events(created_at DESC, status);
CREATE INDEX IF NOT EXISTS idx_lending_events_created_status ON lending_events(created_at DESC, status);

-- Price-based queries for limit orders
CREATE INDEX IF NOT EXISTS idx_limit_order_events_side_price ON limit_order_events(side, trigger_price);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_status_side ON limit_order_events(status, side);

-- DCA execution queries
CREATE INDEX IF NOT EXISTS idx_dca_events_status_frequency ON dca_events(status, frequency);
CREATE INDEX IF NOT EXISTS idx_dca_events_last_execution ON dca_events(last_execution_at) WHERE last_execution_at IS NOT NULL;

-- Lending protocol and token queries
CREATE INDEX IF NOT EXISTS idx_lending_events_protocol_token ON lending_events(lending_protocol, token_mint);
CREATE INDEX IF NOT EXISTS idx_lending_events_action_status ON lending_events(action, status);

-- Token stats time-based queries
CREATE INDEX IF NOT EXISTS idx_token_stats_created_interval ON token_stats(created_at DESC, interval);

-- Partial indexes for active records (more efficient for common queries)
CREATE INDEX IF NOT EXISTS idx_swap_events_active ON swap_events(user_id, created_at) WHERE status = 'confirmed';
CREATE INDEX IF NOT EXISTS idx_dca_events_active ON dca_events(user_id, created_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_limit_order_events_open ON limit_order_events(input_mint, output_mint, trigger_price) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_lending_events_active ON lending_events(user_id, created_at) WHERE status = 'active';

-- Indexes for referral system
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by) WHERE referred_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_referral_stats_volume ON referral_stats(total_volume_usd DESC);