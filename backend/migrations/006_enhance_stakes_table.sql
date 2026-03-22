-- Bank Udin Backend - Enhanced Stakes Table
-- Migration: 006_enhance_stakes_table

-- Add columns to stakes table for better tracking
ALTER TABLE stakes
ADD COLUMN IF NOT EXISTS tx_hash VARCHAR(66),
ADD COLUMN IF NOT EXISTS block_number BIGINT,
ADD COLUMN IF NOT EXISTS block_timestamp TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS unstaked_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS unstake_tx_hash VARCHAR(66);

-- Create index for active stakes
CREATE INDEX IF NOT EXISTS idx_stakes_active ON stakes(is_active);
CREATE INDEX IF NOT EXISTS idx_stakes_block_timestamp ON stakes(block_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_stakes_tx_hash ON stakes(tx_hash);

-- Add foreign key reference from unstakes to stakes
ALTER TABLE unstakes
ADD COLUMN IF NOT EXISTS stake_id UUID REFERENCES stakes(id) ON DELETE SET NULL;

-- Create index for the new foreign key
CREATE INDEX IF NOT EXISTS idx_unstakes_stake_id ON unstakes(stake_id);

-- Add block info to unstakes table for better tracking
ALTER TABLE unstakes
ADD COLUMN IF NOT EXISTS tx_hash VARCHAR(66),
ADD COLUMN IF NOT EXISTS block_number BIGINT,
ADD COLUMN IF NOT EXISTS block_timestamp TIMESTAMPTZ;

-- Create index for unstakes timestamp
CREATE INDEX IF NOT EXISTS idx_unstakes_block_timestamp ON unstakes(block_timestamp DESC);

-- Comments for documentation
COMMENT ON COLUMN stakes.is_active IS 'Soft-delete flag: false if stake has been unstaked';
COMMENT ON COLUMN stakes.unstaked_at IS 'Timestamp when stake was unstaked';
COMMENT ON COLUMN stakes.unstake_tx_hash IS 'Transaction hash of unstake operation';
COMMENT ON COLUMN unstakes.stake_id IS 'Reference to original stake record';
