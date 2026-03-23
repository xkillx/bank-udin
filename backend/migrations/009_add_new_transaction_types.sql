-- Add new transaction types
-- Migration: 009_add_new_transaction_types

-- Add new transaction types to the enum
ALTER TYPE transaction_type ADD VALUE IF NOT EXISTS 'minting' AFTER 'faucet_claim';
ALTER TYPE transaction_type ADD VALUE IF NOT EXISTS 'emergency_withdrawal' AFTER 'withdraw';

-- Add to event type enum as well
ALTER TYPE event_type ADD VALUE IF NOT EXISTS 'minting' AFTER 'faucet_claimed';
ALTER TYPE event_type ADD VALUE IF NOT EXISTS 'emergency_withdrawal' AFTER 'withdrawal';
ALTER TYPE event_type ADD VALUE IF NOT EXISTS 'withdrawal_limit_updated' AFTER 'emergency_withdrawal';

-- Update indexer_state table to track sync statistics
ALTER TABLE indexer_state
ADD COLUMN IF NOT EXISTS events_processed BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS events_failed BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_sync_duration_ms BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS error_count BIGINT DEFAULT 0;

COMMENT ON COLUMN indexer_state.events_processed IS 'Total events successfully processed';
COMMENT ON COLUMN indexer_state.events_failed IS 'Total events that failed to process';
COMMENT ON COLUMN indexer_state.last_sync_duration_ms IS 'Last sync duration in milliseconds';
COMMENT ON COLUMN indexer_state.error_count IS 'Total errors encountered';
