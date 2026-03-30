-- Bank Udin Backend - Dashboard and Reporting Indexes
-- Migration: 010_add_dashboard_indexes
-- Purpose: Optimize queries for dashboard statistics and reporting endpoints

-- Composite indexes for common dashboard query patterns
CREATE INDEX IF NOT EXISTS idx_transactions_type_timestamp
ON transactions(transaction_type, block_timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_timestamp_type
ON transactions(block_timestamp DESC, transaction_type);

-- Index for active stakes queries
CREATE INDEX IF NOT EXISTS idx_stakes_active_created
ON stakes(is_active, created_at DESC);

-- Index for profit distributions ordered by time
CREATE INDEX IF NOT EXISTS idx_profit_distributions_created
ON profit_distributions(created_at DESC);

-- Index for faucet claims ordered by time
CREATE INDEX IF NOT EXISTS idx_faucet_claims_created
ON faucet_claims(created_at DESC);

-- Partial index for active stakes only (optimizes user stake queries)
CREATE INDEX IF NOT EXISTS idx_stakes_active_user
ON stakes(user_address, created_at DESC)
WHERE is_active = true;

-- Index for time-series queries (group by day + transaction type)
CREATE INDEX IF NOT EXISTS idx_transactions_time_series
ON transactions(date_trunc('day', block_timestamp), transaction_type);

-- Index for user activity reports (user + time)
CREATE INDEX IF NOT EXISTS idx_transactions_from_user_time
ON transactions(from_address, block_timestamp DESC)
WHERE from_address IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_to_user_time
ON transactions(to_address, block_timestamp DESC)
WHERE to_address IS NOT NULL;

-- Index for user stake history
CREATE INDEX IF NOT EXISTS idx_stakes_user_created
ON stakes(user_address, created_at DESC);

-- Index for profit claims by user
CREATE INDEX IF NOT EXISTS idx_profit_claims_user_created
ON profit_claims(user_address, created_at DESC);

-- Index for unstakes by user
CREATE INDEX IF NOT EXISTS idx_unstakes_user_created
ON unstakes(user_address, created_at DESC);

-- Composite index for faucet claims by user and time
CREATE INDEX IF NOT EXISTS idx_faucet_claims_user_created
ON faucet_claims(user_address, created_at DESC);

-- Index for transaction volume calculations
CREATE INDEX IF NOT EXISTS idx_transactions_amount
ON transactions(amount DESC)
WHERE amount IS NOT NULL;

-- Covering index for recent activity queries
CREATE INDEX IF NOT EXISTS idx_transactions_recent_activity
ON transactions(block_timestamp DESC, transaction_type, from_address, to_address, amount);

-- Index for top users by transaction count
CREATE INDEX IF NOT EXISTS idx_transactions_user_count
ON transactions(from_address)
WHERE from_address IS NOT NULL;

-- Index for pool statistics queries
CREATE INDEX IF NOT EXISTS idx_stakes_amount
ON stakes(amount)
WHERE is_active = true;

-- Comment indexes for documentation
COMMENT ON INDEX idx_transactions_type_timestamp IS 'Supports transaction type distribution queries';
COMMENT ON INDEX idx_transactions_time_series IS 'Supports time-series aggregation by day';
COMMENT ON INDEX idx_stakes_active_user IS 'Partial index for active stakes queries only';
COMMENT ON INDEX idx_transactions_recent_activity IS 'Covering index for recent activity feed';
