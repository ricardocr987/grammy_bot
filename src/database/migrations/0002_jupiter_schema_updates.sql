-- Migration to update schemas to match Jupiter API responses
-- This migration adds Jupiter-specific fields to existing tables and creates new tables

-- Add Jupiter-specific fields to token_metadata table
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS twitter TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS telegram TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS website TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS dev TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS circ_supply NUMERIC(20, 8);
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS total_supply NUMERIC(20, 8);
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS token_program TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS launchpad TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS partner_config TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS graduated_pool TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS graduated_at TIMESTAMP;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS holder_count INTEGER;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS fdv NUMERIC(20, 8);
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS mcap NUMERIC(20, 8);
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS price_block_id INTEGER;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS liquidity NUMERIC(20, 8);
-- Audit fields
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS is_sus BOOLEAN DEFAULT FALSE;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS mint_authority_disabled BOOLEAN DEFAULT FALSE;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS freeze_authority_disabled BOOLEAN DEFAULT FALSE;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS top_holders_percentage NUMERIC(5, 2);
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS dev_balance_percentage NUMERIC(5, 2);
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS dev_migrations INTEGER DEFAULT 0;
-- Organic score
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS organic_score INTEGER DEFAULT 0;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS organic_score_label TEXT;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS cexes TEXT; -- JSON array of strings
ALTER TABLE token_metadata ADD COLUMN IF NOT EXISTS tags TEXT; -- JSON array of strings

-- Add Jupiter-specific fields to swap_events table
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS other_amount_threshold NUMERIC(20, 8);
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS swap_mode TEXT;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS slippage_bps INTEGER;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS price_impact_pct NUMERIC(10, 6);
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS platform_fee_amount NUMERIC(20, 8);
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS platform_fee_bps INTEGER;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS route_plan TEXT; -- JSON array of route plan objects
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS in_usd_value NUMERIC(20, 8);
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS out_usd_value NUMERIC(20, 8);
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS swap_usd_value NUMERIC(20, 8);
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS router TEXT; -- 'aggregator' | 'jupiterz' | 'dflow' | 'okx'
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS gasless BOOLEAN DEFAULT FALSE;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS request_id TEXT;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS quote_id TEXT;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS maker TEXT;
ALTER TABLE swap_events ADD COLUMN IF NOT EXISTS expire_at TIMESTAMP;

-- Add Jupiter-specific fields to dca_events table
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS user_pubkey TEXT NOT NULL DEFAULT '';
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS order_key TEXT UNIQUE;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS in_deposited NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS in_withdrawn NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS in_left NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS in_used NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS out_received NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS out_withdrawn NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS cycle_frequency TEXT; -- For time-based recurring
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS order_interval TEXT; -- For price-based recurring
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS min_out_amount NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS max_out_amount NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS incremental_usd_value NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS supposed_usd_value NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS estimated_usdc_value_spent NUMERIC(20, 8);
-- Raw amounts (with decimals)
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_in_deposited NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_in_withdrawn NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_in_left NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_in_used NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_out_received NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_out_withdrawn NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_in_amount_per_cycle NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_min_out_amount NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_max_out_amount NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_incremental_usd_value NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_supposed_usd_value NUMERIC(20, 8);
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS raw_estimated_usdc_value_spent NUMERIC(20, 8);
-- Additional fields
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS user_closed BOOLEAN DEFAULT FALSE;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS closed_by TEXT;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS open_tx TEXT;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS close_tx TEXT;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS start_at TIMESTAMP;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS request_id TEXT;
ALTER TABLE dca_events ADD COLUMN IF NOT EXISTS recurring_type TEXT; -- 'time' | 'price'

-- Add Jupiter-specific fields to limit_order_events table
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS maker TEXT NOT NULL DEFAULT '';
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS payer TEXT NOT NULL DEFAULT '';
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS making_amount NUMERIC(20, 8) NOT NULL DEFAULT 0;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS taking_amount NUMERIC(20, 8) NOT NULL DEFAULT 0;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS remaining_making_amount NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS remaining_taking_amount NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS raw_making_amount NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS raw_taking_amount NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS raw_remaining_making_amount NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS raw_remaining_taking_amount NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS slippage_bps INTEGER;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS fee_bps INTEGER;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS expired_at TIMESTAMP;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS open_tx TEXT;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS close_tx TEXT;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS program_version TEXT;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS request_id TEXT;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS compute_unit_price NUMERIC(20, 8);
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS fee_account TEXT;
ALTER TABLE limit_order_events ADD COLUMN IF NOT EXISTS wrap_and_unwrap_sol BOOLEAN DEFAULT FALSE;

-- Create token_stats table for Jupiter statistics
CREATE TABLE IF NOT EXISTS token_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mint_address TEXT NOT NULL REFERENCES token_metadata(mint_address),
    interval TEXT NOT NULL, -- '5m', '1h', '6h', '24h'
    price_change NUMERIC(10, 6),
    holder_change INTEGER,
    liquidity_change NUMERIC(10, 6),
    volume_change NUMERIC(10, 6),
    buy_volume NUMERIC(20, 8),
    sell_volume NUMERIC(20, 8),
    buy_organic_volume NUMERIC(20, 8),
    sell_organic_volume NUMERIC(20, 8),
    num_buys INTEGER,
    num_sells INTEGER,
    num_traders INTEGER,
    num_organic_buyers INTEGER,
    num_net_buyers INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for new fields
CREATE INDEX IF NOT EXISTS idx_token_metadata_organic_score ON token_metadata(organic_score);
CREATE INDEX IF NOT EXISTS idx_token_metadata_is_verified ON token_metadata(is_verified);
CREATE INDEX IF NOT EXISTS idx_token_metadata_mcap ON token_metadata(mcap);
CREATE INDEX IF NOT EXISTS idx_token_metadata_liquidity ON token_metadata(liquidity);

CREATE INDEX IF NOT EXISTS idx_swap_events_router ON swap_events(router);
CREATE INDEX IF NOT EXISTS idx_swap_events_request_id ON swap_events(request_id);
CREATE INDEX IF NOT EXISTS idx_swap_events_quote_id ON swap_events(quote_id);
CREATE INDEX IF NOT EXISTS idx_swap_events_gasless ON swap_events(gasless);

CREATE INDEX IF NOT EXISTS idx_dca_events_user_pubkey ON dca_events(user_pubkey);
CREATE INDEX IF NOT EXISTS idx_dca_events_order_key ON dca_events(order_key);
CREATE INDEX IF NOT EXISTS idx_dca_events_recurring_type ON dca_events(recurring_type);
CREATE INDEX IF NOT EXISTS idx_dca_events_request_id ON dca_events(request_id);

CREATE INDEX IF NOT EXISTS idx_limit_order_events_maker ON limit_order_events(maker);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_payer ON limit_order_events(payer);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_request_id ON limit_order_events(request_id);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_expired_at ON limit_order_events(expired_at);

CREATE INDEX IF NOT EXISTS idx_token_stats_mint_address ON token_stats(mint_address);
CREATE INDEX IF NOT EXISTS idx_token_stats_interval ON token_stats(interval);
CREATE INDEX IF NOT EXISTS idx_token_stats_created_at ON token_stats(created_at);

-- Create trigger for token_stats updated_at
DROP TRIGGER IF EXISTS update_token_stats_updated_at ON token_stats;
CREATE TRIGGER update_token_stats_updated_at BEFORE UPDATE ON token_stats
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update existing records to have default values for new NOT NULL fields
UPDATE dca_events SET user_pubkey = '' WHERE user_pubkey IS NULL;
UPDATE limit_order_events SET maker = '', payer = '', making_amount = 0, taking_amount = 0 
WHERE maker IS NULL OR payer IS NULL OR making_amount IS NULL OR taking_amount IS NULL;
