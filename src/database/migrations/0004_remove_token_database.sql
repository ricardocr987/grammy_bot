-- Migration to remove token database functionality
-- Token metadata is now handled via Jupiter API + Redis cache

-- Drop foreign key constraints that reference token_metadata
ALTER TABLE swap_events DROP CONSTRAINT IF EXISTS swap_events_input_mint_fkey;
ALTER TABLE swap_events DROP CONSTRAINT IF EXISTS swap_events_output_mint_fkey;

ALTER TABLE dca_events DROP CONSTRAINT IF EXISTS dca_events_input_mint_fkey;
ALTER TABLE dca_events DROP CONSTRAINT IF EXISTS dca_events_output_mint_fkey;

ALTER TABLE limit_order_events DROP CONSTRAINT IF EXISTS limit_order_events_input_mint_fkey;
ALTER TABLE limit_order_events DROP CONSTRAINT IF EXISTS limit_order_events_output_mint_fkey;

ALTER TABLE lending_events DROP CONSTRAINT IF EXISTS lending_events_token_mint_fkey;

ALTER TABLE token_stats DROP CONSTRAINT IF EXISTS token_stats_mint_address_fkey;

-- Drop the token_metadata table
DROP TABLE IF EXISTS token_metadata CASCADE;

-- Drop indexes related to token_metadata
DROP INDEX IF EXISTS idx_token_metadata_symbol;
DROP INDEX IF EXISTS idx_token_metadata_coingecko_id;
DROP INDEX IF EXISTS idx_token_metadata_price_updated_at;
DROP INDEX IF EXISTS idx_token_metadata_organic_score;
