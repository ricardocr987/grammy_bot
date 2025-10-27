-- Create enums
DO $$ BEGIN
    CREATE TYPE swap_status AS ENUM ('pending', 'confirmed', 'failed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE dca_status AS ENUM ('active', 'paused', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE dca_frequency AS ENUM ('daily', 'weekly', 'monthly');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE limit_order_status AS ENUM ('open', 'filled', 'cancelled', 'expired');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE limit_order_side AS ENUM ('buy', 'sell');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE lending_action AS ENUM ('lend', 'withdraw');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE lending_status AS ENUM ('active', 'withdrawn', 'failed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY,
    username TEXT,
    first_name TEXT NOT NULL,
    wallet_address TEXT UNIQUE NOT NULL,
    privy_wallet_id TEXT UNIQUE NOT NULL,
    referral_code TEXT UNIQUE NOT NULL,
    referred_by BIGINT REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create token_metadata table
CREATE TABLE IF NOT EXISTS token_metadata (
    mint_address TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    name TEXT NOT NULL,
    decimals INTEGER NOT NULL,
    logo_uri TEXT,
    coingecko_id TEXT,
    price_usd NUMERIC(20, 8),
    price_updated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create swap_events table - ID is the transaction signature
CREATE TABLE IF NOT EXISTS swap_events (
    id TEXT PRIMARY KEY, -- Transaction signature from Jupiter API execute response
    user_id BIGINT NOT NULL REFERENCES users(id),
    wallet_address TEXT NOT NULL,
    input_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    output_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    input_amount NUMERIC(20, 8) NOT NULL,
    output_amount NUMERIC(20, 8) NOT NULL,
    input_symbol TEXT NOT NULL,
    output_symbol TEXT NOT NULL,
    status swap_status NOT NULL DEFAULT 'pending',
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create dca_events table - ID is the on-chain position address
CREATE TABLE IF NOT EXISTS dca_events (
    id TEXT PRIMARY KEY, -- On-chain position address (orderKey from Jupiter Recurring API)
    user_id BIGINT NOT NULL REFERENCES users(id),
    wallet_address TEXT NOT NULL,
    input_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    output_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    amount_per_cycle NUMERIC(20, 8) NOT NULL,
    frequency dca_frequency NOT NULL,
    total_cycles INTEGER NOT NULL DEFAULT 10,
    cycles_executed INTEGER NOT NULL DEFAULT 0,
    order_key TEXT UNIQUE NOT NULL,
    status dca_status NOT NULL DEFAULT 'active',
    last_execution_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create limit_order_events table - ID is the on-chain position address
CREATE TABLE IF NOT EXISTS limit_order_events (
    id TEXT PRIMARY KEY, -- On-chain position address (order from Jupiter Trigger API)
    user_id BIGINT NOT NULL REFERENCES users(id),
    wallet_address TEXT NOT NULL,
    input_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    output_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    input_amount NUMERIC(20, 8) NOT NULL,
    trigger_price NUMERIC(20, 8) NOT NULL,
    side limit_order_side NOT NULL,
    order_key TEXT UNIQUE NOT NULL,
    status limit_order_status NOT NULL DEFAULT 'open',
    filled_amount NUMERIC(20, 8),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create lending_events table - ID is the transaction signature
CREATE TABLE IF NOT EXISTS lending_events (
    id TEXT PRIMARY KEY, -- Transaction signature from lending execution
    user_id BIGINT NOT NULL REFERENCES users(id),
    wallet_address TEXT NOT NULL,
    token_mint TEXT NOT NULL REFERENCES token_metadata(mint_address),
    amount NUMERIC(20, 8) NOT NULL,
    action lending_action NOT NULL,
    apr NUMERIC(10, 4),
    lending_protocol TEXT NOT NULL,
    position_id TEXT,
    status lending_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create referral_stats table
CREATE TABLE IF NOT EXISTS referral_stats (
    user_id BIGINT PRIMARY KEY REFERENCES users(id),
    total_referrals INTEGER NOT NULL DEFAULT 0,
    active_referrals INTEGER NOT NULL DEFAULT 0,
    total_volume_usd NUMERIC(20, 2) NOT NULL DEFAULT 0,
    rewards_earned_usd NUMERIC(20, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_wallet_address ON users(wallet_address);
CREATE INDEX IF NOT EXISTS idx_users_privy_wallet_id ON users(privy_wallet_id);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by);

CREATE INDEX IF NOT EXISTS idx_token_metadata_symbol ON token_metadata(symbol);
CREATE INDEX IF NOT EXISTS idx_token_metadata_coingecko_id ON token_metadata(coingecko_id);
CREATE INDEX IF NOT EXISTS idx_token_metadata_price_updated_at ON token_metadata(price_updated_at);

CREATE INDEX IF NOT EXISTS idx_swap_events_user_id ON swap_events(user_id);
CREATE INDEX IF NOT EXISTS idx_swap_events_status ON swap_events(status);
CREATE INDEX IF NOT EXISTS idx_swap_events_created_at ON swap_events(created_at);

CREATE INDEX IF NOT EXISTS idx_dca_events_user_id ON dca_events(user_id);
CREATE INDEX IF NOT EXISTS idx_dca_events_status ON dca_events(status);
CREATE INDEX IF NOT EXISTS idx_dca_events_order_key ON dca_events(order_key);
CREATE INDEX IF NOT EXISTS idx_dca_events_created_at ON dca_events(created_at);

CREATE INDEX IF NOT EXISTS idx_limit_order_events_user_id ON limit_order_events(user_id);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_status ON limit_order_events(status);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_order_key ON limit_order_events(order_key);
CREATE INDEX IF NOT EXISTS idx_limit_order_events_created_at ON limit_order_events(created_at);

CREATE INDEX IF NOT EXISTS idx_lending_events_user_id ON lending_events(user_id);
CREATE INDEX IF NOT EXISTS idx_lending_events_status ON lending_events(status);
CREATE INDEX IF NOT EXISTS idx_lending_events_protocol ON lending_events(lending_protocol);
CREATE INDEX IF NOT EXISTS idx_lending_events_token_mint ON lending_events(token_mint);
CREATE INDEX IF NOT EXISTS idx_lending_events_position_id ON lending_events(position_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_token_metadata_updated_at ON token_metadata;
CREATE TRIGGER update_token_metadata_updated_at BEFORE UPDATE ON token_metadata
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_dca_events_updated_at ON dca_events;
CREATE TRIGGER update_dca_events_updated_at BEFORE UPDATE ON dca_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_limit_order_events_updated_at ON limit_order_events;
CREATE TRIGGER update_limit_order_events_updated_at BEFORE UPDATE ON limit_order_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_lending_events_updated_at ON lending_events;
CREATE TRIGGER update_lending_events_updated_at BEFORE UPDATE ON lending_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_referral_stats_updated_at ON referral_stats;
CREATE TRIGGER update_referral_stats_updated_at BEFORE UPDATE ON referral_stats
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

