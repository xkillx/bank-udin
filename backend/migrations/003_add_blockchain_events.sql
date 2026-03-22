-- Bank Udin Backend - Blockchain Events Table
-- Migration: 003_add_blockchain_events

-- Create event_type enum
CREATE TYPE event_type AS ENUM (
    'transfer',
    'approval',
    'deposit',
    'withdrawal',
    'stake',
    'unstake',
    'profit_distributed',
    'profit_claimed',
    'faucet_claimed'
);

-- Blockchain events table (raw event logs from contracts)
CREATE TABLE blockchain_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type event_type NOT NULL,

    -- Block information
    block_number BIGINT NOT NULL,
    block_timestamp TIMESTAMPTZ NOT NULL,
    tx_hash VARCHAR(66) NOT NULL,
    tx_index INTEGER NOT NULL,
    log_index INTEGER NOT NULL,

    -- Contract information
    contract_address VARCHAR(42) NOT NULL,

    -- Event parameters (stored as JSONB for flexibility)
    event_data JSONB NOT NULL,

    -- Parsed values
    from_address VARCHAR(42),
    to_address VARCHAR(42),
    amount NUMERIC(78, 0),

    -- Processing status
    processed BOOLEAN NOT NULL DEFAULT false,
    processed_at TIMESTAMPTZ,

    -- Audit
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX idx_events_block_number ON blockchain_events(block_number DESC);
CREATE INDEX idx_events_tx_hash ON blockchain_events(tx_hash);
CREATE INDEX idx_events_contract_address ON blockchain_events(contract_address);
CREATE INDEX idx_events_from_address ON blockchain_events(from_address);
CREATE INDEX idx_events_to_address ON blockchain_events(to_address);
CREATE INDEX idx_events_processed ON blockchain_events(processed);
CREATE INDEX idx_events_event_data ON blockchain_events USING GIN(event_data);

-- Unique constraint to prevent duplicate events
CREATE UNIQUE INDEX idx_events_unique
ON blockchain_events(block_number, tx_hash, log_index);

-- Comment for documentation
COMMENT ON TABLE blockchain_events IS 'Raw blockchain event logs from smart contracts, separate from derived transaction records';
COMMENT ON COLUMN blockchain_events.event_data IS 'Flexible JSON storage for event parameters, allows schema evolution without migrations';
