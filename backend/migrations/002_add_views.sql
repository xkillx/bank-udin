-- Bank Udin Backend - Views for Aggregation
-- Migration: 002_add_views

-- User summary view
CREATE OR REPLACE VIEW user_summary AS
SELECT
    u.address,
    u.created_at AS first_seen,
    COUNT(DISTINCT t.tx_hash) AS total_transactions,
    COALESCE(SUM(CASE
        WHEN t.transaction_type = 'deposit' THEN CAST(t.amount AS NUMERIC)
        ELSE 0
    END), 0) AS total_deposited,
    COALESCE(SUM(CASE
        WHEN t.transaction_type = 'withdraw' THEN CAST(t.amount AS NUMERIC)
        ELSE 0
    END), 0) AS total_withdrawn,
    COALESCE(SUM(CASE
        WHEN t.transaction_type = 'stake' THEN CAST(t.amount AS NUMERIC)
        ELSE 0
    END), 0) AS total_staked,
    COALESCE(SUM(CASE
        WHEN t.transaction_type = 'profit_claimed' THEN CAST(t.amount AS NUMERIC)
        ELSE 0
    END), 0) AS total_profits_claimed,
    COALESCE(MAX(t.block_timestamp), u.created_at) AS last_activity
FROM users u
LEFT JOIN transactions t ON (
    t.from_address = u.address OR t.to_address = u.address
)
GROUP BY u.address, u.created_at;

-- Pool statistics view
CREATE OR REPLACE VIEW pool_stats AS
SELECT
    (SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM stakes) AS total_staked,
    (SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM unstakes) AS total_unstaked,
    (SELECT COALESCE(SUM(CAST(total_amount AS NUMERIC)), 0) FROM profit_distributions) AS total_profit_distributed,
    (SELECT COUNT(DISTINCT user_address) FROM stakes) AS unique_stakers,
    (SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM stakes) -
    (SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM unstakes) AS current_pool_size;

-- Recent transactions view
CREATE OR REPLACE VIEW recent_transactions AS
SELECT
    t.transaction_type,
    t.from_address,
    t.to_address,
    t.amount,
    t.block_timestamp,
    t.tx_hash,
    t.status
FROM transactions t
ORDER BY t.block_timestamp DESC
LIMIT 100;
