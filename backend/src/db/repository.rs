use super::models::{PoolStats, RecentActivity, Transaction, UserSummary};
use crate::error::AppError;
use sqlx::{PgPool, Row};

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
}
