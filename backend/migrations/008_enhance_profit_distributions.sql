-- Bank Udin Backend - Enhanced Profit Distributions
-- Migration: 008_enhance_profit_distributions

-- Add columns to profit_distributions table
ALTER TABLE profit_distributions
ADD COLUMN IF NOT EXISTS distribution_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS tx_hash VARCHAR(66),
ADD COLUMN IF NOT EXISTS block_number BIGINT,
ADD COLUMN IF NOT EXISTS block_timestamp TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS pool_size_before NUMERIC(78, 0),
ADD COLUMN IF NOT EXISTS profit_percentage NUMERIC(5, 2); -- e.g., 5.25 for 5.25%

-- Create indexes for profit distributions
CREATE INDEX IF NOT EXISTS idx_profit_distributions_tx_hash ON profit_distributions(tx_hash);
CREATE INDEX IF NOT EXISTS idx_profit_distributions_block_timestamp ON profit_distributions(block_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_profit_distributions_distribution_id ON profit_distributions(distribution_id);

-- Enhance profit_claims table
ALTER TABLE profit_claims
ADD COLUMN IF NOT EXISTS tx_hash VARCHAR(66),
ADD COLUMN IF NOT EXISTS block_number BIGINT,
ADD COLUMN IF NOT EXISTS block_timestamp TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS distribution_id UUID REFERENCES profit_distributions(id) ON DELETE SET NULL;

-- Create indexes for profit claims
CREATE INDEX IF NOT EXISTS idx_profit_claims_distribution_id ON profit_claims(distribution_id);
CREATE INDEX IF NOT EXISTS idx_profit_claims_tx_hash ON profit_claims(tx_hash);
CREATE INDEX IF NOT EXISTS idx_profit_claims_block_timestamp ON profit_claims(block_timestamp DESC);

-- Comments for documentation
COMMENT ON COLUMN profit_distributions.distribution_id IS 'Human-readable distribution identifier (e.g., "dist-001")';
COMMENT ON COLUMN profit_distributions.pool_size_before IS 'Pool size before profit was added';
COMMENT ON COLUMN profit_distributions.profit_percentage IS 'Profit as percentage of pool size (e.g., 5.25 for 5.25%)';
COMMENT ON COLUMN profit_claims.distribution_id IS 'Reference to the profit distribution event';
