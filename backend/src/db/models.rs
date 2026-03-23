use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Transaction types enum
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "transaction_type", rename_all = "snake_case")]
pub enum TransactionType {
    TokenTransfer,
    FaucetClaim,
    Minting,
    Deposit,
    Withdraw,
    EmergencyWithdrawal,
    Stake,
    Unstake,
    ProfitDistributed,
    ProfitClaimed,
}

/// Event types enum for blockchain events
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "event_type", rename_all = "snake_case")]
pub enum EventType {
    Transfer,
    Approval,
    Deposit,
    Withdrawal,
    Stake,
    Unstake,
    ProfitDistributed,
    ProfitClaimed,
    FaucetClaimed,
}

/// Indexer sync status
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SyncStatus {
    Syncing,
    Synced,
    Error,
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

/// User record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct User {
    pub id: Uuid,
    pub address: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub first_seen_block: Option<i64>,
    pub first_seen_tx: Option<String>,
}

/// Blockchain event record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BlockchainEvent {
    pub id: Uuid,
    pub event_type: EventType,
    pub block_number: i64,
    pub block_timestamp: DateTime<Utc>,
    pub tx_hash: String,
    pub tx_index: i32,
    pub log_index: i32,
    pub contract_address: String,
    pub event_data: serde_json::Value,
    pub from_address: Option<String>,
    pub to_address: Option<String>,
    pub amount: Option<String>,
    pub processed: bool,
    pub processed_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

/// Stake record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stake {
    pub id: Uuid,
    pub user_address: String,
    pub amount: String,
    pub tx_hash: Option<String>,
    pub block_number: Option<i64>,
    pub block_timestamp: Option<DateTime<Utc>>,
    pub is_active: bool,
    pub unstaked_at: Option<DateTime<Utc>>,
    pub unstake_tx_hash: Option<String>,
    pub created_at: DateTime<Utc>,
}

/// Unstake record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Unstake {
    pub id: Uuid,
    pub user_address: String,
    pub amount: String,
    pub stake_id: Option<Uuid>,
    pub tx_hash: Option<String>,
    pub block_number: Option<i64>,
    pub block_timestamp: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

/// Profit distribution record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfitDistribution {
    pub id: Uuid,
    pub distribution_id: Option<String>,
    pub total_amount: String,
    pub pool_size_before: Option<String>,
    pub profit_percentage: Option<String>,
    pub tx_hash: Option<String>,
    pub block_number: Option<i64>,
    pub block_timestamp: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

/// Profit claim record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfitClaim {
    pub id: Uuid,
    pub user_address: String,
    pub amount: String,
    pub distribution_id: Option<Uuid>,
    pub tx_hash: Option<String>,
    pub block_number: Option<i64>,
    pub block_timestamp: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

/// Faucet claim record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FaucetClaim {
    pub id: Uuid,
    pub user_address: String,
    pub amount: String,
    pub tx_hash: Option<String>,
    pub block_number: Option<i64>,
    pub block_timestamp: Option<DateTime<Utc>>,
    pub ip_address: Option<String>,
    pub created_at: DateTime<Utc>,
}

/// Indexer state record from the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexerState {
    pub id: Uuid,
    pub contract_name: String,
    pub contract_address: String,
    pub last_block_number: i64,
    pub last_block_hash: Option<String>,
    pub sync_status: String,
    pub last_sync_at: Option<DateTime<Utc>>,
    pub error_message: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
