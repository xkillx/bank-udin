-- Bank Udin Backend - Helper Functions and Triggers
-- Migration: 005_add_helper_functions

-- Function: Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to users table
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to indexer_state table
DROP TRIGGER IF EXISTS update_indexer_state_updated_at ON indexer_state;
CREATE TRIGGER update_indexer_state_updated_at
    BEFORE UPDATE ON indexer_state
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function: Get or create user by address
CREATE OR REPLACE FUNCTION get_or_create_user(p_address VARCHAR(42))
RETURNS UUID AS $$
DECLARE
    v_user_id UUID;
BEGIN
    SELECT id INTO v_user_id FROM users WHERE address = p_address;

    IF NOT FOUND THEN
        INSERT INTO users (address)
        VALUES (p_address)
        RETURNING id INTO v_user_id;
    END IF;

    RETURN v_user_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Calculate current pool size
CREATE OR REPLACE FUNCTION get_current_pool_size()
RETURNS NUMERIC AS $$
DECLARE
    v_staked NUMERIC;
    v_unstaked NUMERIC;
BEGIN
    SELECT COALESCE(SUM(amount), 0) INTO v_staked
    FROM stakes;

    SELECT COALESCE(SUM(amount), 0) INTO v_unstaked
    FROM unstakes;

    RETURN v_staked - v_unstaked;
END;
$$ LANGUAGE plpgsql;

-- Function: Get user's total stake amount
CREATE OR REPLACE FUNCTION get_user_stake_amount(p_address VARCHAR(42))
RETURNS NUMERIC AS $$
DECLARE
    v_staked NUMERIC;
    v_unstaked NUMERIC;
BEGIN
    SELECT COALESCE(SUM(amount), 0) INTO v_staked
    FROM stakes
    WHERE user_address = p_address;

    SELECT COALESCE(SUM(amount), 0) INTO v_unstaked
    FROM unstakes
    WHERE user_address = p_address;

    RETURN v_staked - v_unstaked;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark blockchain event as processed
CREATE OR REPLACE FUNCTION mark_event_processed(p_event_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE blockchain_events
    SET processed = true,
        processed_at = NOW()
    WHERE id = p_event_id;

    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON FUNCTION update_updated_at_column() IS 'Automatically updates updated_at column on row modification';
COMMENT ON FUNCTION get_or_create_user(VARCHAR(42)) IS 'Returns existing user ID or creates new user and returns ID';
COMMENT ON FUNCTION get_current_pool_size() IS 'Calculates current investment pool size (total staked - total unstaked)';
COMMENT ON FUNCTION get_user_stake_amount(VARCHAR(42)) IS 'Calculates user''s net staked amount (staked - unstaked)';
COMMENT ON FUNCTION mark_event_processed(UUID) IS 'Marks a blockchain event as processed with timestamp';
