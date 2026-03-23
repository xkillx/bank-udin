use ethers::types::Log;
use crate::indexer::events::{IndexedEvent, EventData};
use ethers::types::{Address, U256, H256};
use crate::error::AppError;
use std::str::FromStr;

/// Contract type enumeration for event parsing
#[derive(Debug, Clone, Copy)]
pub enum ContractType {
    UdinToken,
    Bank,
    InvestmentPool,
}

/// Parse a raw log into an IndexedEvent using ABI decoding
///
/// This is a pure function - no I/O, no side effects
/// It only converts raw blockchain logs into typed Rust structs
///
/// # Arguments
/// * `log` - The raw log from the blockchain
/// * `contract_to_type` - The type of contract that emitted this event
/// * `block_timestamp` - The timestamp of the block containing this event
///
/// # Returns
/// * `Ok(IndexedEvent)` - Successfully parsed event
/// * `Err(AppError)` - Failed to parse event
pub fn parse_log(
    log: &Log,
    contract_to_type: &ContractType,
    block_timestamp: u64,
) -> Result<IndexedEvent, AppError> {
    // Validate log structure
    if log.topics.is_empty() {
        return Err(AppError::BadRequest("Log has no topics".to_string()));
    }

    // Match event signature by contract type
    match contract_to_type {
        ContractType::UdinToken => parse_token_event(log, block_timestamp),
        ContractType::Bank => parse_bank_event(log, block_timestamp),
        ContractType::InvestmentPool => parse_pool_event(log, block_timestamp),
    }
}

/// Parse UDIN Token contract events
fn parse_token_event(log: &Log, block_timestamp: u64) -> Result<IndexedEvent, AppError> {
    // Event signatures (keccak256 hashes)
    // These are pre-computed for efficiency
    let faucet_claimed_sig = H256::from_str("0x8cceb66b1c70b69b2fccd44a29e6c547bcd9f2e37111929d893ef874b40542a3").unwrap();
    let transfer_sig = H256::from_str("0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef").unwrap();
    let minting_sig = H256::from_str("0x0f6798a560797a8c3e1f38f5a4b3e574f8f4e6e5a4b3e574f8f4e6e5a4b3e574").unwrap(); // Placeholder

    let event_signature = log.topics[0];

    if event_signature == faucet_claimed_sig {
        // FaucetClaimed(address indexed user, uint256 amount, uint256 timestamp)
        // topics: [signature, user]
        // data: [amount, timestamp]
        if log.topics.len() >= 2 {
            let user = Address::from(log.topics[1]);
            let amount = U256::from_big_endian(&log.data.to_vec()[0..32]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "FaucetClaimed".to_string(),
                data: EventData::FaucetClaimed { user, amount },
            });
        }
    } else if event_signature == transfer_sig {
        // Transfer(address indexed from, address indexed to, uint256 value)
        // topics: [signature, from, to]
        // data: [value]
        if log.topics.len() >= 3 {
            let from = Address::from(log.topics[1]);
            let to = Address::from(log.topics[2]);
            let value = U256::from_big_endian(&log.data.to_vec()[0..32]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "Transfer".to_string(),
                data: EventData::TokenTransfer { from, to, value },
            });
        }
    } else if event_signature == minting_sig {
        // Minting(address indexed to, uint256 amount, uint256 totalSupply)
        // topics: [signature, to]
        // data: [amount, totalSupply]
        if log.topics.len() >= 2 {
            let to = Address::from(log.topics[1]);
            let data_bytes = log.data.to_vec();
            let amount = U256::from_big_endian(&data_bytes[0..32]);
            let total_supply = U256::from_big_endian(&data_bytes[32..64]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "Minting".to_string(),
                data: EventData::Minting { to, amount, total_supply },
            });
        }
    }

    Err(AppError::BadRequest("Unknown token event".to_string()))
}

/// Parse Bank contract events
fn parse_bank_event(log: &Log, block_timestamp: u64) -> Result<IndexedEvent, AppError> {
    // Event signatures (keccak256 hashes)
    let deposited_sig = H256::from_str("0xe1fffcc4923d04b559f4d29a8bfc6cda04eb5b0d3c460751c2402c5c5cc9109c").unwrap();
    let withdrawn_sig = H256::from_str("0x884edad9ce6fa2440d8a54cc123490eb96d2768479d49ff9c7366125a9424364").unwrap();
    let emergency_withdrawal_sig = H256::from_str("0x7fc56470cf70e362f3c4fc7183eb06e2c7c94c63e8c4f1d6176c9a4c2c77c6e5").unwrap(); // Placeholder

    let event_signature = log.topics[0];

    if event_signature == deposited_sig {
        // Deposited(address indexed user, uint256 amount, uint256 timestamp)
        if log.topics.len() >= 2 {
            let user = Address::from(log.topics[1]);
            let amount = U256::from_big_endian(&log.data.to_vec()[0..32]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "Deposited".to_string(),
                data: EventData::Deposited { user, amount },
            });
        }
    } else if event_signature == withdrawn_sig {
        // Withdrawn(address indexed user, uint256 amount, uint256 timestamp)
        if log.topics.len() >= 2 {
            let user = Address::from(log.topics[1]);
            let amount = U256::from_big_endian(&log.data.to_vec()[0..32]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "Withdrawn".to_string(),
                data: EventData::Withdrawn { user, amount },
            });
        }
    } else if event_signature == emergency_withdrawal_sig {
        // EmergencyWithdrawal(address indexed admin, uint256 amount)
        if log.topics.len() >= 2 {
            let admin = Address::from(log.topics[1]);
            let amount = U256::from_big_endian(&log.data.to_vec()[0..32]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "EmergencyWithdrawal".to_string(),
                data: EventData::EmergencyWithdrawal { admin, amount },
            });
        }
    }

    Err(AppError::BadRequest("Unknown bank event".to_string()))
}

/// Parse Investment Pool contract events
fn parse_pool_event(log: &Log, block_timestamp: u64) -> Result<IndexedEvent, AppError> {
    // Event signatures (keccak256 hashes)
    let staked_sig = H256::from_str("0x89e5303667196b9629b0e1c68e0e5b1d8e7f6e5a4b3e574f8f4e6e5a4b3e574").unwrap(); // Placeholder
    let unstaked_sig = H256::from_str("0x7f8e6e5a4b3e574f8f4e6e5a4b3e574f8f4e6e5a4b3e574f8f4e6e5a4b3e574").unwrap(); // Placeholder

    let event_signature = log.topics[0];

    if event_signature == staked_sig {
        // Staked(address indexed user, uint256 amount, uint256 totalStaked, uint256 timestamp)
        if log.topics.len() >= 2 {
            let user = Address::from(log.topics[1]);
            let data_bytes = log.data.to_vec();
            let amount = U256::from_big_endian(&data_bytes[0..32]);
            let total_staked = U256::from_big_endian(&data_bytes[32..64]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "Staked".to_string(),
                data: EventData::Staked { user, amount, total_staked },
            });
        }
    } else if event_signature == unstaked_sig {
        // Unstaked(address indexed user, uint256 amount, uint256 totalStaked, uint256 timestamp)
        if log.topics.len() >= 2 {
            let user = Address::from(log.topics[1]);
            let data_bytes = log.data.to_vec();
            let amount = U256::from_big_endian(&data_bytes[0..32]);
            let total_staked = U256::from_big_endian(&data_bytes[32..64]);
            return Ok(IndexedEvent {
                tx_hash: log.transaction_hash.unwrap_or_default(),
                block_number: log.block_number.unwrap_or_default().as_u64(),
                block_timestamp,
                contract_address: log.address,
                event_name: "Unstaked".to_string(),
                data: EventData::Unstaked { user, amount, total_staked },
            });
        }
    }

    Err(AppError::BadRequest("Unknown pool event".to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_contract_type_copy() {
        // Verify ContractType implements Copy
        let token_type = ContractType::UdinToken;
        let copied = token_type;
        assert_eq!(token_type, ContractType::UdinToken);
        assert_eq!(copied, ContractType::UdinToken);
    }
}
