-- Bank Udin Backend - Indexer State Tracking
-- Migration: 004_add_indexer_state

-- Indexer state table for tracking synchronization progress
CREATE TABLE indexer_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_name TEXT NOT NULL UNIQUE,
    contract_address VARCHAR(42) NOT NULL,
    last_block_number BIGINT NOT NULL DEFAULT 0,
    last_block_hash VARCHAR(66),

    -- Sync status
    sync_status TEXT NOT NULL DEFAULT 'syncing', -- syncing, synced, error
    last_sync_at TIMESTAMPTZ,
    error_message TEXT,

    -- Audit
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_indexer_state_contract ON indexer_state(contract_name);
CREATE INDEX idx_indexer_state_sync_status ON indexer_state(sync_status);

-- Comments for documentation
COMMENT ON TABLE indexer_state IS 'Tracks block synchronization state for each indexed contract';
COMMENT ON COLUMN indexer_state.sync_status IS 'Possible values: syncing, synced, error';
COMMENT ON COLUMN indexer_state.last_block_number IS 'The last block number that has been processed';
