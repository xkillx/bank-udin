use ethers::types::{Address, H256, U256};
use serde::{Deserialize, Serialize};
use std::fmt;

/// Indexed blockchain event
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexedEvent {
    pub tx_hash: H256,
    pub block_number: u64,
    pub block_timestamp: u64,
    pub contract_address: Address,
    pub event_name: String,
    pub data: EventData,
}

/// Event data variants for all contract events
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum EventData {
    TokenTransfer {
        from: Address,
        to: Address,
        value: U256,
    },
    FaucetClaimed {
        user: Address,
        amount: U256,
    },
    Minting {
        to: Address,
        amount: U256,
        total_supply: U256,
    },
    Deposited {
        user: Address,
        amount: U256,
    },
    Withdrawn {
        user: Address,
        amount: U256,
    },
    EmergencyWithdrawal {
        admin: Address,
        amount: U256,
    },
    WithdrawalLimitUpdated {
        old_limit: U256,
        new_limit: U256,
    },
    Staked {
        user: Address,
        amount: U256,
        total_staked: U256,
    },
    Unstaked {
        user: Address,
        amount: U256,
        total_staked: U256,
    },
    ProfitDistributed {
        distributor: Address,
        amount: U256,
        profit_per_share: U256,
    },
    ProfitClaimed {
        user: Address,
        amount: U256,
        total_claimed: U256,
    },
}

impl fmt::Display for EventData {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            EventData::TokenTransfer { from, to, value } => {
                write!(f, "TokenTransfer: {} -> {} ({})", from, to, value)
            }
            EventData::FaucetClaimed { user, amount } => {
                write!(f, "FaucetClaimed: {} claimed {}", user, amount)
            }
            EventData::Minting { to, amount, .. } => {
                write!(f, "Minting: {} minted {}", to, amount)
            }
            EventData::Deposited { user, amount } => {
                write!(f, "Deposited: {} deposited {}", user, amount)
            }
            EventData::Withdrawn { user, amount } => {
                write!(f, "Withdrawn: {} withdrew {}", user, amount)
            }
            EventData::EmergencyWithdrawal { admin, amount } => {
                write!(f, "EmergencyWithdrawal: {} withdrew {}", admin, amount)
            }
            EventData::WithdrawalLimitUpdated { old_limit, new_limit } => {
                write!(f, "WithdrawalLimitUpdated: {} -> {}", old_limit, new_limit)
            }
            EventData::Staked { user, amount, .. } => {
                write!(f, "Staked: {} staked {}", user, amount)
            }
            EventData::Unstaked { user, amount, .. } => {
                write!(f, "Unstaked: {} unstaked {}", user, amount)
            }
            EventData::ProfitDistributed { amount, .. } => {
                write!(f, "ProfitDistributed: {} total", amount)
            }
            EventData::ProfitClaimed { user, amount, .. } => {
                write!(f, "ProfitClaimed: {} claimed {}", user, amount)
            }
        }
    }
}

/// Event signatures (keccak256 hashes) for identifying events
pub struct EventSignatures;

impl EventSignatures {
    // UDINToken events
    pub const TRANSFER: &str = "Transfer(address,address,uint256)";
    pub const FAUCET_CLAIMED: &str = "FaucetClaimed(address,uint256,uint256)";

    // BankContract events
    pub const DEPOSITED: &str = "Deposited(address,uint256,uint256)";
    pub const WITHDRAWN: &str = "Withdrawn(address,uint256,uint256)";

    // InvestmentPool events
    pub const STAKED: &str = "Staked(address,uint256,uint256,uint256)";
    pub const UNSTAKED: &str = "Unstaked(address,uint256,uint256,uint256)";
    pub const PROFIT_DISTRIBUTED: &str = "ProfitDistributed(address,uint256,uint256,uint256)";
    pub const PROFIT_CLAIMED: &str = "ProfitClaimed(address,uint256,uint256,uint256)";
}
