use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Transaction types enum
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "transaction_type", rename_all = "snake_case")]
pub enum TransactionType {
    TokenTransfer,
    FaucetClaim,
    Deposit,
    Withdraw,
    Stake,
    Unstake,
    ProfitDistributed,
    ProfitClaimed,
}

/// Transaction record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: Uuid,
    pub tx_hash: String,
    pub block_number: i64,
    pub block_timestamp: DateTime<Utc>,
    pub transaction_type: TransactionType,
    pub from_address: Option<String>,
    pub to_address: Option<String>,
    pub amount: Option<String>, // Using String for BigInt/numeric values
    pub gas_used: Option<i64>,
    pub gas_price: Option<String>,
    pub status: String,
    pub created_at: DateTime<Utc>,
    pub event_data: Option<serde_json::Value>,
}

/// User summary statistics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserSummary {
    pub address: String,
    pub first_seen: DateTime<Utc>,
    pub total_transactions: i64,
    pub total_deposited: String,
    pub total_withdrawn: String,
    pub total_staked: String,
    pub total_profits_claimed: String,
    pub last_activity: DateTime<Utc>,
}

/// Pool statistics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PoolStats {
    pub total_staked: String,
    pub total_unstaked: String,
    pub total_profit_distributed: String,
    pub unique_stakers: i64,
    pub current_pool_size: String,
}

/// Recent activity item
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecentActivity {
    pub transaction_type: TransactionType,
    pub from_address: Option<String>,
    pub to_address: Option<String>,
    pub amount: Option<String>,
    pub timestamp: DateTime<Utc>,
    pub tx_hash: String,
}
