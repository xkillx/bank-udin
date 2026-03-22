-- Bank Udin Backend - Initial Database Schema
-- Migration: 001_initial_schema

-- Create transaction_type enum
CREATE TYPE transaction_type AS ENUM (
    'token_transfer',
    'faucet_claim',
    'deposit',
    'withdraw',
    'stake',
    'unstake',
    'profit_distributed',
    'profit_claimed'
);

-- Users table (tracked by wallet address)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    address VARCHAR(42) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    first_seen_block BIGINT,
    first_seen_tx VARCHAR(66)
);

CREATE INDEX idx_users_address ON users(address);

-- Transactions table (all blockchain events)
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tx_hash VARCHAR(66) UNIQUE NOT NULL,
    block_number BIGINT NOT NULL,
    block_timestamp TIMESTAMPTZ NOT NULL,
    transaction_type transaction_type NOT NULL,
    from_address VARCHAR(42),
    to_address VARCHAR(42),
    amount NUMERIC(78, 0),
    gas_used BIGINT,
    gas_price NUMERIC(78, 0),
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    event_data JSONB
);

CREATE INDEX idx_transactions_tx_hash ON transactions(tx_hash);
CREATE INDEX idx_transactions_block_number ON transactions(block_number);
CREATE INDEX idx_transactions_from_address ON transactions(from_address);
CREATE INDEX idx_transactions_to_address ON transactions(to_address);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);
CREATE INDEX idx_transactions_timestamp ON transactions(block_timestamp DESC);

-- Bank operations table
CREATE TABLE bank_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    user_address VARCHAR(42) NOT NULL,
    operation_type VARCHAR(10) NOT NULL,
    amount NUMERIC(78, 0) NOT NULL,
    bank_balance_after NUMERIC(78, 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bank_ops_user ON bank_operations(user_address);
CREATE INDEX idx_bank_ops_type ON bank_operations(operation_type);

-- Investment pool stakes
CREATE TABLE stakes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    user_address VARCHAR(42) NOT NULL,
    amount NUMERIC(78, 0) NOT NULL,
    pool_total_after NUMERIC(78, 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stakes_user ON stakes(user_address);

-- Investment pool unstakes
CREATE TABLE unstakes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    user_address VARCHAR(42) NOT NULL,
    amount NUMERIC(78, 0) NOT NULL,
    pool_total_after NUMERIC(78, 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_unstakes_user ON unstakes(user_address);

-- Profit distributions
CREATE TABLE profit_distributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    distributor_address VARCHAR(42) NOT NULL,
    total_amount NUMERIC(78, 0) NOT NULL,
    profit_per_share NUMERIC(78, 0) NOT NULL,
    pool_total_at_distribution NUMERIC(78, 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Profit claims
CREATE TABLE profit_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    user_address VARCHAR(42) NOT NULL,
    amount NUMERIC(78, 0) NOT NULL,
    total_claimed_by_user NUMERIC(78, 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profit_claims_user ON profit_claims(user_address);

-- Faucet claims
CREATE TABLE faucet_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    user_address VARCHAR(42) NOT NULL,
    amount NUMERIC(78, 0) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_faucet_claims_user ON faucet_claims(user_address);
