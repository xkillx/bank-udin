//! Dashboard and reporting repository methods
//!
//! This module contains database queries for dashboard statistics,
//! time-series data, and reporting endpoints.

use crate::db::models::TransactionType;
use crate::error::AppError;
use chrono::{DateTime, Utc};
use sqlx::{PgPool, Row};

/// Dashboard statistics data
pub struct DashboardStatsData {
    pub total_users: i64,
    pub active_users_24h: i64,
    pub new_users_24h: i64,
    pub total_transactions: i64,
    pub transactions_24h: i64,
    pub total_volume: String,
    pub total_staked: String,
    pub pool_size: String,
    pub unique_stakers: i64,
    pub total_profit_distributed: String,
    pub profit_distributions_count: i64,
    pub faucet_claims: i64,
    pub faucet_distributed: String,
    pub last_updated: DateTime<Utc>,
}

/// Time-series data point
pub struct TimeSeriesDataPoint {
    pub timestamp: DateTime<Utc>,
    pub value: i64,
    pub label: String,
}

/// Transaction type breakdown
pub struct TransactionTypeBreakdown {
    pub transaction_type: TransactionType,
    pub count: i64,
    pub percentage: f64,
}

/// User ranking data
pub struct UserRankingData {
    pub address: String,
    pub rank: i32,
    pub value: String,
    pub label: String,
}

/// Dashboard and reporting repository
pub struct DashboardRepository {
    pool: PgPool,
}

impl DashboardRepository {
    /// Create a new dashboard repository
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Get overall dashboard statistics
    pub async fn get_dashboard_stats(&self) -> Result<DashboardStatsData, AppError> {
        let row = sqlx::query(
            r#"
            WITH user_metrics AS (
                SELECT
                    COUNT(*) as total_users,
                    COUNT(DISTINCT CASE WHEN u.created_at > NOW() - INTERVAL '24 hours' THEN u.address END) as new_users_24h,
                    COUNT(DISTINCT CASE WHEN t.block_timestamp > NOW() - INTERVAL '24 hours' THEN t.from_address END) as active_users_24h
                FROM users u
                LEFT JOIN transactions t ON t.from_address = u.address OR t.to_address = u.address
            ),
            transaction_metrics AS (
                SELECT
                    COUNT(*) as total_transactions,
                    COUNT(CASE WHEN t.block_timestamp > NOW() - INTERVAL '24 hours' THEN 1 END) as transactions_24h,
                    COALESCE(SUM(CAST(t.amount AS NUMERIC)), 0) as total_volume
                FROM transactions t
            ),
            pool_metrics AS (
                SELECT
                    COALESCE(SUM(CAST(s.amount AS NUMERIC)), 0) as total_staked,
                    COUNT(DISTINCT s.user_address) as unique_stakers
                FROM stakes s
                WHERE s.is_active = true
            ),
            profit_metrics AS (
                SELECT
                    COUNT(*) as profit_distributions_count,
                    COALESCE(SUM(CAST(pd.total_amount AS NUMERIC)), 0) as total_profit_distributed
                FROM profit_distributions pd
            ),
            faucet_metrics AS (
                SELECT
                    COUNT(*) as faucet_claims,
                    COALESCE(SUM(CAST(fc.amount AS NUMERIC)), 0) as faucet_distributed
                FROM faucet_claims fc
            )
            SELECT
                um.total_users,
                um.active_users_24h,
                um.new_users_24h,
                tm.total_transactions,
                tm.transactions_24h,
                tm.total_volume::text,
                pm.total_staked::text,
                pm.total_staked::text as pool_size,
                pm.unique_stakers,
                prm.total_profit_distributed::text,
                prm.profit_distributions_count,
                fm.faucet_claims,
                fm.faucet_distributed::text
            FROM user_metrics um, transaction_metrics tm, pool_metrics pm, profit_metrics prm, faucet_metrics fm
            "#,
        )
        .fetch_one(&self.pool)
        .await?;

        Ok(DashboardStatsData {
            total_users: row.try_get("total_users").unwrap_or(0),
            active_users_24h: row.try_get("active_users_24h").unwrap_or(0),
            new_users_24h: row.try_get("new_users_24h").unwrap_or(0),
            total_transactions: row.try_get("total_transactions").unwrap_or(0),
            transactions_24h: row.try_get("transactions_24h").unwrap_or(0),
            total_volume: row.try_get("total_volume").unwrap_or_else(|_| "0".to_string()),
            total_staked: row.try_get("total_staked").unwrap_or_else(|_| "0".to_string()),
            pool_size: row.try_get("pool_size").unwrap_or_else(|_| "0".to_string()),
            unique_stakers: row.try_get("unique_stakers").unwrap_or(0),
            total_profit_distributed: row.try_get("total_profit_distributed").unwrap_or_else(|_| "0".to_string()),
            profit_distributions_count: row.try_get("profit_distributions_count").unwrap_or(0),
            faucet_claims: row.try_get("faucet_claims").unwrap_or(0),
            faucet_distributed: row.try_get("faucet_distributed").unwrap_or_else(|_| "0".to_string()),
            last_updated: Utc::now(),
        })
    }

    /// Get time-series data for charts
    pub async fn get_timeseries_data(
        &self,
        interval: &str,
        periods: i64,
        metric: &str,
    ) -> Result<Vec<TimeSeriesDataPoint>, AppError> {
        let truncate_unit = match interval {
            "hour" => "hour",
            "day" => "day",
            "week" => "week",
            "month" => "month",
            _ => "day",
        };

        let (column, table) = match metric {
            "transactions" => ("COUNT(*)", "transactions"),
            "volume" => ("COALESCE(SUM(CAST(amount AS NUMERIC)), 0)", "transactions"),
            "users" => ("COUNT(DISTINCT from_address)", "transactions"),
            "stakes" => ("COUNT(*)", "stakes"),
            "profits" => ("COUNT(*)", "profit_distributions"),
            _ => ("COUNT(*)", "transactions"),
        };

        let rows = sqlx::query(
            &format!(
                r#"
                SELECT
                    date_trunc('{}', block_timestamp) as timestamp,
                    {} as value
                FROM {}
                WHERE block_timestamp >= NOW() - INTERVAL '1 {}' * $1
                GROUP BY date_trunc('{}', block_timestamp)
                ORDER BY timestamp ASC
                "#,
                truncate_unit, column, table, truncate_unit, truncate_unit
            )
        )
        .bind(periods)
        .fetch_all(&self.pool)
        .await?;

        let data_points = rows
            .into_iter()
            .map(|row| {
                Ok(TimeSeriesDataPoint {
                    timestamp: row.try_get("timestamp")?,
                    value: row.try_get::<i64, _>("value").unwrap_or(0),
                    label: row.try_get::<DateTime<Utc>, _>("timestamp")?
                        .format("%Y-%m-%d %H:%M")
                        .to_string(),
                })
            })
            .collect::<Result<Vec<_>, AppError>>()?;

        Ok(data_points)
    }

    /// Get transaction distribution by type
    pub async fn get_transaction_distribution(&self) -> Result<Vec<TransactionTypeBreakdown>, AppError> {
        let rows = sqlx::query(
            r#"
            SELECT
                transaction_type,
                COUNT(*) as count
            FROM transactions
            GROUP BY transaction_type
            ORDER BY count DESC
            "#,
        )
        .fetch_all(&self.pool)
        .await?;

        let total: i64 = rows.iter().map(|r| r.try_get::<i64, _>("count").unwrap_or(0)).sum();

        let distribution = rows
            .into_iter()
            .map(|row| {
                let count = row.try_get::<i64, _>("count").unwrap_or(0);
                Ok(TransactionTypeBreakdown {
                    transaction_type: row.try_get("transaction_type")?,
                    count,
                    percentage: if total > 0 {
                        (count as f64 / total as f64) * 100.0
                    } else {
                        0.0
                    },
                })
            })
            .collect::<Result<Vec<_>, AppError>>()?;

        Ok(distribution)
    }

    /// Get top users by various metrics
    pub async fn get_top_users(
        &self,
        limit: i64,
        sort_by: &str,
    ) -> Result<Vec<UserRankingData>, AppError> {
        let order_by = match sort_by {
            "volume" => "total_volume DESC",
            "stakes" => "total_staked DESC",
            "profits" => "total_profits DESC",
            _ => "transaction_count DESC",
        };

        let rows = sqlx::query(
            &format!(
                r#"
                SELECT
                    address,
                    COUNT(DISTINCT tx_hash) as transaction_count,
                    COALESCE(SUM(CASE WHEN amount IS NOT NULL THEN CAST(amount AS NUMERIC) ELSE 0 END), 0) as total_volume,
                    COALESCE((SELECT SUM(CAST(amount AS NUMERIC)) FROM stakes WHERE user_address = t.from_address AND is_active = true), 0) as total_staked,
                    COALESCE((SELECT SUM(CAST(amount AS NUMERIC)) FROM profit_claims WHERE user_address = t.from_address), 0) as total_profits
                FROM (
                    SELECT from_address as address, tx_hash, amount
                    FROM transactions
                    WHERE from_address IS NOT NULL
                    UNION ALL
                    SELECT to_address as address, tx_hash, amount
                    FROM transactions
                    WHERE to_address IS NOT NULL
                ) t
                GROUP BY address
                ORDER BY {}
                LIMIT $1
                "#,
                order_by
            )
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        let users = rows
            .into_iter()
            .enumerate()
            .map(|(idx, row)| {
                Ok(UserRankingData {
                    address: row.try_get("address")?,
                    rank: (idx + 1) as i32,
                    value: row.try_get::<String, _>("total_volume").unwrap_or_else(|_| "0".to_string()),
                    label: match sort_by {
                        "volume" => "Total Volume",
                        "stakes" => "Total Staked",
                        "profits" => "Total Profits",
                        _ => "Transactions",
                    }.to_string(),
                })
            })
            .collect::<Result<Vec<_>, AppError>>()?;

        Ok(users)
    }

    /// Get live transactions for real-time feed
    pub async fn get_live_transactions(
        &self,
        limit: i64,
        transaction_types: Option<Vec<String>>,
    ) -> Result<Vec<crate::db::models::Transaction>, AppError> {
        let rows = if let Some(types) = transaction_types {
            sqlx::query(
                r#"
                SELECT id, tx_hash, block_number, block_timestamp,
                       transaction_type, from_address, to_address,
                       amount, gas_used, gas_price, status, created_at,
                       event_data
                FROM transactions
                WHERE transaction_type = ANY($1)
                ORDER BY block_timestamp DESC
                LIMIT $2
                "#,
            )
            .bind(&types)
            .bind(limit)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query(
                r#"
                SELECT id, tx_hash, block_number, block_timestamp,
                       transaction_type, from_address, to_address,
                       amount, gas_used, gas_price, status, created_at,
                       event_data
                FROM transactions
                ORDER BY block_timestamp DESC
                LIMIT $1
                "#,
            )
            .bind(limit)
            .fetch_all(&self.pool)
            .await?
        };

        let transactions = rows
            .into_iter()
            .map(|row| crate::db::models::Transaction {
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

        Ok(transactions)
    }

    /// Get indexer status for all contracts
    pub async fn get_all_indexer_states(&self) -> Result<Vec<crate::db::models::IndexerState>, AppError> {
        let rows = sqlx::query(
            r#"
            SELECT id, contract_name, contract_address, last_block_number, last_block_hash,
                   sync_status, last_sync_at, error_message, created_at, updated_at
            FROM indexer_state
            ORDER BY contract_name
            "#,
        )
        .fetch_all(&self.pool)
        .await?;

        let states = rows
            .into_iter()
            .map(|row| crate::db::models::IndexerState {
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
            })
            .collect();

        Ok(states)
    }
}
