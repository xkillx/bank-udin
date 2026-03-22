-- Bank Udin Backend - Enhanced Faucet Claims Table
-- Migration: 007_add_faucet_claims_enhancements

-- Add columns to faucet_claims for better tracking and rate limiting
ALTER TABLE faucet_claims
ADD COLUMN IF NOT EXISTS tx_hash VARCHAR(66) UNIQUE,
ADD COLUMN IF NOT EXISTS block_number BIGINT,
ADD COLUMN IF NOT EXISTS block_timestamp TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS ip_address INET;

-- Create indexes for faucet claims
CREATE INDEX IF NOT EXISTS idx_faucet_claims_tx_hash ON faucet_claims(tx_hash);
CREATE INDEX IF NOT EXISTS idx_faucet_claims_created_at ON faucet_claims(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_faucet_claims_ip_address ON faucet_claims(ip_address);

-- Comments for documentation
COMMENT ON COLUMN faucet_claims.tx_hash IS 'Transaction hash of the faucet claim';
COMMENT ON COLUMN faucet_claims.block_number IS 'Block number when faucet claim occurred';
COMMENT ON COLUMN faucet_claims.block_timestamp IS 'Block timestamp when faucet claim occurred';
COMMENT ON COLUMN faucet_claims.ip_address IS 'IP address for rate limiting (optional)';
