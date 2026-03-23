use super::models::{
    BlockchainEvent, FaucetClaim, IndexerState, PoolStats, ProfitClaim, ProfitDistribution,
    RecentActivity, Stake, Transaction, Unstake, User, UserSummary,
};
use crate::error::AppError;
use sqlx::{PgPool, Row};
use uuid::Uuid;

/// Repository for database operations
#[derive(Clone)]
pub struct Repository {
    pool: PgPool,
}

impl Repository {
    /// Create a new repository
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Get the database pool
    pub fn get_pool(&self) -> &PgPool {
        &self.pool
    }

    /// Get transaction history for an address
    pub async fn get_transactions_by_address(
        &self,
        address: &str,
        limit: i64,
        offset: i64,
    ) -> Result<(Vec<Transaction>, i64), AppError> {
        // Get total count
        let count_row = sqlx::query(
            r#"
            SELECT COUNT(*) as count
            FROM transactions
            WHERE from_address = $1 OR to_address = $1
            "#,
        )
        .bind(address)
        .fetch_one(&self.pool)
        .await?;

        let total: i64 = count_row.try_get("count")?;

        // Get transactions
        let rows = sqlx::query(
            r#"
            SELECT id, tx_hash, block_number, block_timestamp,
                   transaction_type, from_address, to_address,
                   amount, gas_used, gas_price, status, created_at,
                   event_data
            FROM transactions
            WHERE from_address = $1 OR to_address = $1
            ORDER BY block_timestamp DESC
            LIMIT $2 OFFSET $3
            "#,
        )
        .bind(address)
        .bind(limit)
        .bind(offset)
        .fetch_all(&self.pool)
        .await?;

        let transactions: Vec<Transaction> = rows
            .into_iter()
            .map(|row| Transaction {
                id: row.try_get("id").unwrap(),
                tx_hash: row.try_get("tx_hash").unwrap(),
                block_number: row.try_get("block_number").unwrap(),
                block_timestamp: row.try_get("block_timestamp").unwrap(),
                transaction_type: row.try_get("transaction_type").unwrap(),
                from_address: row.try_get("from_address").ok(),
                to_address: row.try_get("to_address").ok(),
                amount: row.try_get("amount").ok(),
                gas_used: row.try_get("gas_used").ok(),
                gas_price: row.try_get("gas_price").ok(),
                status: row.try_get("status").unwrap(),
                created_at: row.try_get("created_at").unwrap(),
                event_data: row.try_get("event_data").ok(),
            })
            .collect();

        Ok((transactions, total))
    }

    /// Get user summary statistics
    pub async fn get_user_summary(&self, address: &str) -> Result<UserSummary, AppError> {
        let row = sqlx::query(
            r#"
            SELECT
                u.address,
                u.created_at as first_seen,
                COUNT(DISTINCT t.tx_hash) as total_transactions,
                COALESCE(SUM(CASE
                    WHEN t.transaction_type = 'deposit' THEN t.amount
                    ELSE '0'
                END), '0') as total_deposited,
                COALESCE(SUM(CASE
                    WHEN t.transaction_type = 'withdraw' THEN t.amount
                    ELSE '0'
                END), '0') as total_withdrawn,
                COALESCE(SUM(CASE
                    WHEN t.transaction_type = 'stake' THEN t.amount
                    ELSE '0'
                END), '0') as total_staked,
                COALESCE(SUM(CASE
                    WHEN t.transaction_type = 'profit_claimed' THEN t.amount
                    ELSE '0'
                END), '0') as total_profits_claimed,
                COALESCE(MAX(t.block_timestamp), u.created_at) as last_activity
            FROM users u
            LEFT JOIN transactions t ON (
                t.from_address = u.address OR t.to_address = u.address
            )
            WHERE u.address = $1
            GROUP BY u.address, u.created_at
            "#,
        )
        .bind(address)
        .fetch_optional(&self.pool)
        .await?;

        match row {
            Some(row) => Ok(UserSummary {
                address: row.try_get("address").unwrap(),
                first_seen: row.try_get("first_seen").unwrap(),
                total_transactions: row.try_get("total_transactions").unwrap_or(0),
                total_deposited: row.try_get("total_deposited").unwrap(),
                total_withdrawn: row.try_get("total_withdrawn").unwrap(),
                total_staked: row.try_get("total_staked").unwrap(),
                total_profits_claimed: row.try_get("total_profits_claimed").unwrap(),
                last_activity: row.try_get("last_activity").unwrap(),
            }),
            None => Err(AppError::NotFound(format!("User {} not found", address))),
        }
    }

    /// Get pool statistics
    pub async fn get_pool_stats(&self) -> Result<PoolStats, AppError> {
        let row = sqlx::query(
            r#"
            SELECT
                (SELECT COALESCE(CAST(SUM(amount) AS TEXT), '0') FROM stakes) as total_staked,
                (SELECT COALESCE(CAST(SUM(amount) AS TEXT), '0') FROM unstakes) as total_unstaked,
                (SELECT COALESCE(CAST(SUM(total_amount) AS TEXT), '0') FROM profit_distributions) as total_profit_distributed,
                (SELECT COUNT(DISTINCT user_address) FROM stakes) as unique_stakers,
                COALESCE(
                    CAST((SELECT COALESCE(SUM(amount), 0) FROM stakes) -
                         (SELECT COALESCE(SUM(amount), 0) FROM unstakes) AS TEXT),
                    '0'
                ) as current_pool_size
            "#,
        )
        .fetch_one(&self.pool)
        .await?;

        Ok(PoolStats {
            total_staked: row.try_get("total_staked").unwrap(),
            total_unstaked: row.try_get("total_unstaked").unwrap(),
            total_profit_distributed: row.try_get("total_profit_distributed").unwrap(),
            unique_stakers: row.try_get("unique_stakers").unwrap_or(0),
            current_pool_size: row.try_get("current_pool_size").unwrap(),
        })
    }

    /// Get recent activity
    pub async fn get_recent_activity(&self, limit: i64) -> Result<Vec<RecentActivity>, AppError> {
        let rows = sqlx::query(
            r#"
            SELECT
                transaction_type,
                from_address,
                to_address,
                amount,
                block_timestamp as timestamp,
                tx_hash
            FROM transactions
            ORDER BY block_timestamp DESC
            LIMIT $1
            "#,
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        let activity = rows
            .into_iter()
            .map(|row| RecentActivity {
                transaction_type: row.try_get("transaction_type").unwrap(),
                from_address: row.try_get("from_address").ok(),
                to_address: row.try_get("to_address").ok(),
                amount: row.try_get("amount").ok(),
                timestamp: row.try_get("timestamp").unwrap(),
                tx_hash: row.try_get("tx_hash").unwrap(),
            })
            .collect();

        Ok(activity)
    }

    // ========== User Operations ==========

    /// Get user by address
    pub async fn get_user(&self, address: &str) -> Result<Option<User>, AppError> {
        let row = sqlx::query(
            r#"
            SELECT id, address, created_at, updated_at, first_seen_block, first_seen_tx
            FROM users
            WHERE address = $1
            "#,
        )
        .bind(address)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|row| User {
            id: row.try_get("id").unwrap(),
            address: row.try_get("address").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
            first_seen_block: row.try_get("first_seen_block").ok(),
            first_seen_tx: row.try_get("first_seen_tx").ok(),
        }))
    }

    /// Get or create user by address
    pub async fn get_or_create_user(&self, address: &str) -> Result<User, AppError> {
        // First try to get existing user
        if let Some(user) = self.get_user(address).await? {
            return Ok(user);
        }

        // Create new user
        let row = sqlx::query(
            r#"
            INSERT INTO users (address)
            VALUES ($1)
            RETURNING id, address, created_at, updated_at, first_seen_block, first_seen_tx
            "#,
        )
        .bind(address)
        .fetch_one(&self.pool)
        .await?;

        Ok(User {
            id: row.try_get("id").unwrap(),
            address: row.try_get("address").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
            first_seen_block: row.try_get("first_seen_block").ok(),
            first_seen_tx: row.try_get("first_seen_tx").ok(),
        })
    }

    /// Update user's last seen block
    pub async fn update_user_last_seen(
        &self,
        address: &str,
        block_number: i64,
        tx_hash: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            r#"
            UPDATE users
            SET first_seen_block = COALESCE($2, first_seen_block),
                first_seen_tx = COALESCE($3, first_seen_tx)
            WHERE address = $1
            "#,
        )
        .bind(address)
        .bind(block_number)
        .bind(tx_hash)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    // ========== Blockchain Event Operations ==========

    /// Insert a blockchain event
    pub async fn insert_blockchain_event(&self, event: &BlockchainEvent) -> Result<Uuid, AppError> {
        let row = sqlx::query(
            r#"
            INSERT INTO blockchain_events (
                event_type, block_number, block_timestamp, tx_hash, tx_index, log_index,
                contract_address, event_data, from_address, to_address, amount
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            ON CONFLICT (block_number, tx_hash, log_index) DO NOTHING
            RETURNING id
            "#,
        )
        .bind(&event.event_type)
        .bind(event.block_number)
        .bind(event.block_timestamp)
        .bind(&event.tx_hash)
        .bind(event.tx_index)
        .bind(event.log_index)
        .bind(&event.contract_address)
        .bind(&event.event_data)
        .bind(&event.from_address)
        .bind(&event.to_address)
        .bind(&event.amount)
        .fetch_optional(&self.pool)
        .await?;

        match row {
            Some(row) => Ok(row.try_get("id")?),
            None => Err(AppError::BadRequest("Event already exists".to_string())),
        }
    }

    /// Get unprocessed blockchain events
    pub async fn get_unprocessed_events(&self, limit: i64) -> Result<Vec<BlockchainEvent>, AppError> {
        let rows = sqlx::query(
            r#"
            SELECT id, event_type, block_number, block_timestamp, tx_hash, tx_index, log_index,
                   contract_address, event_data, from_address, to_address, amount,
                   processed, processed_at, created_at
            FROM blockchain_events
            WHERE processed = false
            ORDER BY block_number ASC
            LIMIT $1
            "#,
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        rows.into_iter()
            .map(|row| {
                Ok(BlockchainEvent {
                    id: row.try_get("id")?,
                    event_type: row.try_get("event_type")?,
                    block_number: row.try_get("block_number")?,
                    block_timestamp: row.try_get("block_timestamp")?,
                    tx_hash: row.try_get("tx_hash")?,
                    tx_index: row.try_get("tx_index")?,
                    log_index: row.try_get("log_index")?,
                    contract_address: row.try_get("contract_address")?,
                    event_data: row.try_get("event_data")?,
                    from_address: row.try_get("from_address").ok(),
                    to_address: row.try_get("to_address").ok(),
                    amount: row.try_get("amount").ok(),
                    processed: row.try_get("processed")?,
                    processed_at: row.try_get("processed_at").ok(),
                    created_at: row.try_get("created_at")?,
                })
            })
            .collect()
    }

    /// Mark blockchain event as processed
    pub async fn mark_event_processed(&self, event_id: Uuid) -> Result<(), AppError> {
        sqlx::query(
            r#"
            UPDATE blockchain_events
            SET processed = true, processed_at = NOW()
            WHERE id = $1
            "#,
        )
        .bind(event_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    // ========== Staking Operations ==========

    /// Insert a new stake record
    pub async fn insert_stake(&self, stake: &Stake) -> Result<Uuid, AppError> {
        let row = sqlx::query(
            r#"
            INSERT INTO stakes (user_address, amount, tx_hash, block_number, block_timestamp, is_active)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id
            "#,
        )
        .bind(&stake.user_address)
        .bind(&stake.amount)
        .bind(&stake.tx_hash)
        .bind(stake.block_number)
        .bind(stake.block_timestamp)
        .bind(stake.is_active)
        .fetch_one(&self.pool)
        .await?;

        Ok(row.try_get("id")?)
    }

    /// Get active stakes for a user
    pub async fn get_active_stakes(&self, address: &str) -> Result<Vec<Stake>, AppError> {
        let rows = sqlx::query(
            r#"
            SELECT id, user_address, amount, tx_hash, block_number, block_timestamp,
                   is_active, unstaked_at, unstake_tx_hash, created_at
            FROM stakes
            WHERE user_address = $1 AND is_active = true
            ORDER BY created_at DESC
            "#,
        )
        .bind(address)
        .fetch_all(&self.pool)
        .await?;

        rows.into_iter()
            .map(|row| {
                Ok(Stake {
                    id: row.try_get("id")?,
                    user_address: row.try_get("user_address")?,
                    amount: row.try_get("amount")?,
                    tx_hash: row.try_get("tx_hash").ok(),
                    block_number: row.try_get("block_number").ok(),
                    block_timestamp: row.try_get("block_timestamp").ok(),
                    is_active: row.try_get("is_active")?,
                    unstaked_at: row.try_get("unstaked_at").ok(),
                    unstake_tx_hash: row.try_get("unstake_tx_hash").ok(),
                    created_at: row.try_get("created_at")?,
                })
            })
            .collect()
    }

    /// Insert a new unstake record
    pub async fn insert_unstake(&self, unstake: &Unstake) -> Result<Uuid, AppError> {
        let row = sqlx::query(
            r#"
            INSERT INTO unstakes (user_address, amount, stake_id, tx_hash, block_number, block_timestamp)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id
            "#,
        )
        .bind(&unstake.user_address)
        .bind(&unstake.amount)
        .bind(unstake.stake_id)
        .bind(&unstake.tx_hash)
        .bind(unstake.block_number)
        .bind(unstake.block_timestamp)
        .fetch_one(&self.pool)
        .await?;

        Ok(row.try_get("id")?)
    }

    // ========== Indexer State Operations ==========

    /// Get indexer state for a contract
    pub async fn get_indexer_state(
        &self,
        contract_name: &str,
    ) -> Result<Option<IndexerState>, AppError> {
        let row = sqlx::query(
            r#"
            SELECT id, contract_name, contract_address, last_block_number, last_block_hash,
                   sync_status, last_sync_at, error_message, created_at, updated_at
            FROM indexer_state
            WHERE contract_name = $1
            "#,
        )
        .bind(contract_name)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|row| IndexerState {
            id: row.try_get("id").unwrap(),
            contract_name: row.try_get("contract_name").unwrap(),
            contract_address: row.try_get("contract_address").unwrap(),
            last_block_number: row.try_get("last_block_number").unwrap(),
            last_block_hash: row.try_get("last_block_hash").ok(),
            sync_status: row.try_get("sync_status").unwrap(),
            last_sync_at: row.try_get("last_sync_at").ok(),
            error_message: row.try_get("error_message").ok(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        }))
    }

    /// Update or create indexer state
    pub async fn upsert_indexer_state(&self, state: &IndexerState) -> Result<(), AppError> {
        sqlx::query(
            r#"
            INSERT INTO indexer_state (
                contract_name, contract_address, last_block_number, last_block_hash,
                sync_status, last_sync_at, error_message
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (contract_name) DO UPDATE
            SET last_block_number = EXCLUDED.last_block_number,
                last_block_hash = EXCLUDED.last_block_hash,
                sync_status = EXCLUDED.sync_status,
                last_sync_at = EXCLUDED.last_sync_at,
                error_message = EXCLUDED.error_message,
                updated_at = NOW()
            "#,
        )
        .bind(&state.contract_name)
        .bind(&state.contract_address)
        .bind(state.last_block_number)
        .bind(&state.last_block_hash)
        .bind(&state.sync_status)
        .bind(state.last_sync_at)
        .bind(&state.error_message)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    // ===== Indexer Repository Methods =====

    /// Get the last indexed block number
    pub async fn get_last_indexed_block(&self) -> Result<u64, AppError> {
        let row = sqlx::query!(
            "SELECT MAX(last_block_number) as last_block FROM indexer_state"
        )
        .fetch_one(&self.pool)
        .await?;

        Ok(row.last_block.unwrap_or(0) as u64)
    }

    /// Update the last indexed block number
    pub async fn update_last_indexed_block(&self, block: u64) -> Result<(), AppError> {
        // Update all contracts to the same block (simplified approach)
        sqlx::query!(
            "UPDATE indexer_state SET last_block_number = $1, updated_at = NOW()",
            block as i64
        )
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert raw event log into blockchain_events table
    pub async fn insert_raw_event(
        &self,
        log: &ethers::types::Log,
        block_timestamp: u64,
        indexed_event: &crate::indexer::events::IndexedEvent,
    ) -> Result<(), AppError> {
        use chrono::{DateTime, Utc};
        use serde_json::json;

        let timestamp = DateTime::<Utc>::from_timestamp(block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        // Convert log to JSON
        let event_data = json!({
            "topics": log.topics.iter().map(|t| format!("{:?}", t)).collect::<Vec<_>>(),
            "data": format!("0x{}", hex::encode(&log.data.to_vec())),
            "event_name": indexed_event.event_name,
        });

        sqlx::query(
            r#"
            INSERT INTO blockchain_events (
                event_type, block_number, block_timestamp, tx_hash, tx_index, log_index,
                contract_address, event_data, from_address, to_address, amount, processed
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, false
            )
            ON CONFLICT (block_number, tx_hash, log_index) DO NOTHING
            "#
        )
        .bind(indexed_event.event_name.to_lowercase())
        .bind(log.block_number.unwrap_or_default().as_u64() as i64)
        .bind(timestamp)
        .bind(format!("{:?}", log.transaction_hash.unwrap_or_default()))
        .bind(log.transaction_index.unwrap_or_default().as_u32() as i32)
        .bind(log.log_index.unwrap_or_default().as_u32() as i32)
        .bind(format!("{:?}", log.address))
        .bind(event_data)
        .bind(None::<String>)  // from_address (could extract from indexed_event if needed)
        .bind(None::<String>)  // to_address
        .bind(None::<String>)  // amount
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}

/// Indexer-specific repository for sync state management
#[derive(Clone)]
pub struct IndexerRepository {
    pool: PgPool,
}

impl IndexerRepository {
    /// Create a new indexer repository
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Get the database pool
    pub fn get_pool(&self) -> &PgPool {
        &self.pool
    }

    /// Get the last indexed block number
    pub async fn get_last_indexed_block(&self) -> Result<u64, AppError> {
        let row = sqlx::query!(
            "SELECT MAX(last_block_number) as last_block FROM indexer_state"
        )
        .fetch_one(&self.pool)
        .await?;

        Ok(row.last_block.unwrap_or(0) as u64)
    }

    /// Update the last indexed block number
    pub async fn update_last_indexed_block(&self, block: u64) -> Result<(), AppError> {
        // Update all contracts to the same block (simplified approach)
        sqlx::query!(
            "UPDATE indexer_state SET last_block_number = $1, updated_at = NOW()",
            block as i64
        )
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert raw event log into blockchain_events table
    pub async fn insert_raw_event(
        &self,
        log: &ethers::types::Log,
        block_timestamp: u64,
        indexed_event: &crate::indexer::events::IndexedEvent,
    ) -> Result<(), AppError> {
        use chrono::{DateTime, Utc};
        use serde_json::json;

        let timestamp = DateTime::<Utc>::from_timestamp(block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        // Convert log to JSON
        let event_data = json!({
            "topics": log.topics.iter().map(|t| format!("{:?}", t)).collect::<Vec<_>>(),
            "data": format!("0x{}", hex::encode(&log.data.to_vec())),
            "event_name": indexed_event.event_name,
        });

        sqlx::query(
            r#"
            INSERT INTO blockchain_events (
                event_type, block_number, block_timestamp, tx_hash, tx_index, log_index,
                contract_address, event_data, from_address, to_address, amount, processed
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, false
            )
            ON CONFLICT (block_number, tx_hash, log_index) DO NOTHING
            "#
        )
        .bind(indexed_event.event_name.to_lowercase())
        .bind(log.block_number.unwrap_or_default().as_u64() as i64)
        .bind(timestamp)
        .bind(format!("{:?}", log.transaction_hash.unwrap_or_default()))
        .bind(log.transaction_index.unwrap_or_default().as_u32() as i32)
        .bind(log.log_index.unwrap_or_default().as_u32() as i32)
        .bind(format!("{:?}", log.address))
        .bind(event_data)
        .bind(None::<String>)  // from_address (could extract from indexed_event if needed)
        .bind(None::<String>)  // to_address
        .bind(None::<String>)  // amount
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}
