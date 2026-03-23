use super::events::IndexedEvent;
use crate::db::models::TransactionType;
use crate::error::AppError;
use chrono::{DateTime, Utc};
use serde_json::json;
use sqlx::PgPool;

/// Event processor - converts indexed events to database records
pub struct EventProcessor {
    pool: PgPool,
}

impl EventProcessor {
    /// Create a new event processor
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Process a single indexed event
    pub async fn process_event(&self, event: &IndexedEvent) -> Result<(), AppError> {
        match event.data {
            super::events::EventData::TokenTransfer { ref from, ref to, ref value } => {
                self.insert_transaction(
                    event,
                    TransactionType::TokenTransfer,
                    Some(from.to_string()),
                    Some(to.to_string()),
                    Some(value.to_string()),
                )
                .await?;
            }
            super::events::EventData::FaucetClaimed { ref user, ref amount } => {
                self.insert_transaction(
                    event,
                    TransactionType::FaucetClaim,
                    Some(user.to_string()),
                    None,
                    Some(amount.to_string()),
                )
                .await?;

                // Also insert into faucet_claims table
                self.insert_faucet_claim(event, user, amount).await?;
            }
            super::events::EventData::Minting { ref to, ref amount, .. } => {
                self.insert_transaction(
                    event,
                    TransactionType::Minting,
                    None,
                    Some(to.to_string()),
                    Some(amount.to_string()),
                )
                .await?;
            }
            super::events::EventData::Deposited { ref user, ref amount } => {
                self.insert_transaction(
                    event,
                    TransactionType::Deposit,
                    Some(user.to_string()),
                    None,
                    Some(amount.to_string()),
                )
                .await?;

                self.insert_bank_operation(event, user, "deposit", amount).await?;
            }
            super::events::EventData::Withdrawn { ref user, ref amount } => {
                self.insert_transaction(
                    event,
                    TransactionType::Withdraw,
                    None,
                    Some(user.to_string()),
                    Some(amount.to_string()),
                )
                .await?;

                self.insert_bank_operation(event, user, "withdraw", amount).await?;
            }
            super::events::EventData::EmergencyWithdrawal { ref admin, ref amount } => {
                self.insert_transaction(
                    event,
                    TransactionType::EmergencyWithdrawal,
                    Some(admin.to_string()),
                    None,
                    Some(amount.to_string()),
                )
                .await?;
            }
            super::events::EventData::WithdrawalLimitUpdated { ref old_limit, ref new_limit } => {
                // Just log this event, don't create a transaction
                tracing::info!(
                    "Withdrawal limit updated: {} -> {}",
                    old_limit,
                    new_limit
                );
            }
            super::events::EventData::Staked { ref user, ref amount, .. } => {
                self.insert_transaction(
                    event,
                    TransactionType::Stake,
                    Some(user.to_string()),
                    None,
                    Some(amount.to_string()),
                )
                .await?;

                self.insert_stake(event, user, amount).await?;
            }
            super::events::EventData::Unstaked { ref user, ref amount, .. } => {
                self.insert_transaction(
                    event,
                    TransactionType::Unstake,
                    Some(user.to_string()),
                    None,
                    Some(amount.to_string()),
                )
                .await?;

                self.insert_unstake(event, user, amount).await?;
            }
            super::events::EventData::ProfitDistributed {
                ref distributor,
                ref amount,
                ref profit_per_share,
            } => {
                self.insert_transaction(
                    event,
                    TransactionType::ProfitDistributed,
                    Some(distributor.to_string()),
                    None,
                    Some(amount.to_string()),
                )
                .await?;

                self.insert_profit_distribution(event, distributor, amount, profit_per_share)
                    .await?;
            }
            super::events::EventData::ProfitClaimed {
                ref user,
                ref amount,
                ref total_claimed,
            } => {
                self.insert_transaction(
                    event,
                    TransactionType::ProfitClaimed,
                    None,
                    Some(user.to_string()),
                    Some(amount.to_string()),
                )
                .await?;

                self.insert_profit_claim(event, user, amount, total_claimed).await?;
            }
        }

        Ok(())
    }

    /// Insert base transaction record
    async fn insert_transaction(
        &self,
        event: &IndexedEvent,
        tx_type: TransactionType,
        from: Option<String>,
        to: Option<String>,
        amount: Option<String>,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO transactions (
                tx_hash, block_number, block_timestamp, transaction_type,
                from_address, to_address, amount, status, event_data
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed', $8)
            ON CONFLICT (tx_hash) DO NOTHING
            "#,
        )
        .bind(format!("{:?}", event.tx_hash))
        .bind(event.block_number as i64)
        .bind(timestamp)
        .bind(tx_type)
        .bind(from)
        .bind(to)
        .bind(amount.clone())
        .bind(json!({
            "contract_address": format!("{:?}", event.contract_address),
            "event_name": event.event_name,
            "amount": amount,
        }))
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert faucet claim record
    async fn insert_faucet_claim(
        &self,
        event: &IndexedEvent,
        user: &ethers::types::Address,
        amount: &ethers::types::U256,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO faucet_claims (user_address, amount, created_at)
            VALUES ($1, $2, $3)
            "#,
        )
        .bind(format!("{:?}", user))
        .bind(amount.to_string())
        .bind(timestamp)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert bank operation record
    async fn insert_bank_operation(
        &self,
        event: &IndexedEvent,
        user: &ethers::types::Address,
        op_type: &str,
        amount: &ethers::types::U256,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO bank_operations (user_address, operation_type, amount, created_at)
            VALUES ($1, $2, $3, $4)
            "#,
        )
        .bind(format!("{:?}", user))
        .bind(op_type)
        .bind(amount.to_string())
        .bind(timestamp)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert stake record
    async fn insert_stake(
        &self,
        event: &IndexedEvent,
        user: &ethers::types::Address,
        amount: &ethers::types::U256,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO stakes (user_address, amount, created_at)
            VALUES ($1, $2, $3)
            "#,
        )
        .bind(format!("{:?}", user))
        .bind(amount.to_string())
        .bind(timestamp)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert unstake record
    async fn insert_unstake(
        &self,
        event: &IndexedEvent,
        user: &ethers::types::Address,
        amount: &ethers::types::U256,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO unstakes (user_address, amount, created_at)
            VALUES ($1, $2, $3)
            "#,
        )
        .bind(format!("{:?}", user))
        .bind(amount.to_string())
        .bind(timestamp)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert profit distribution record
    async fn insert_profit_distribution(
        &self,
        event: &IndexedEvent,
        distributor: &ethers::types::Address,
        amount: &ethers::types::U256,
        profit_per_share: &ethers::types::U256,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO profit_distributions (distributor_address, amount, profit_per_share, created_at)
            VALUES ($1, $2, $3, $4)
            "#,
        )
        .bind(format!("{:?}", distributor))
        .bind(amount.to_string())
        .bind(profit_per_share.to_string())
        .bind(timestamp)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Insert profit claim record
    async fn insert_profit_claim(
        &self,
        event: &IndexedEvent,
        user: &ethers::types::Address,
        amount: &ethers::types::U256,
        total_claimed: &ethers::types::U256,
    ) -> Result<(), AppError> {
        let timestamp = DateTime::<Utc>::from_timestamp(event.block_timestamp as i64, 0)
            .unwrap_or_else(|| Utc::now());

        sqlx::query(
            r#"
            INSERT INTO profit_claims (user_address, amount, total_claimed_by_user, created_at)
            VALUES ($1, $2, $3, $4)
            "#,
        )
        .bind(format!("{:?}", user))
        .bind(amount.to_string())
        .bind(total_claimed.to_string())
        .bind(timestamp)
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}
