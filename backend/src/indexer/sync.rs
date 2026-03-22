use super::processor::EventProcessor;
use crate::config::PolygonConfig;
use crate::error::AppError;
use ethers::{
    providers::{Middleware, Provider, Http},
    types::{Filter, Log, ValueOrArray, H256},
};
use std::time::Duration;
use tokio::time::interval;
use tracing::{info, warn, error};

/// Event indexer - polls blockchain for new events
pub struct EventIndexer {
    provider: Provider<Http>,
    processor: EventProcessor,
    config: PolygonConfig,
    poll_interval: Duration,
    start_block: u64,
    current_block: u64,
}

impl EventIndexer {
    /// Create a new event indexer
    pub async fn new(
        rpc_url: &str,
        config: PolygonConfig,
        processor: EventProcessor,
        start_block: u64,
        poll_interval_ms: u64,
    ) -> Result<Self, AppError> {
        let provider = Provider::<Http>::try_from(rpc_url)
            .map_err(|e| AppError::Blockchain(format!("Invalid RPC URL: {}", e)))?;

        Ok(Self {
            provider,
            processor,
            config,
            poll_interval: Duration::from_millis(poll_interval_ms),
            start_block,
            current_block: start_block,
        })
    }

    /// Run the indexer (blocking)
    pub async fn run(&mut self) -> Result<(), AppError> {
        info!("Starting event indexer from block {}", self.start_block);

        // Get the current block number
        match self.provider.get_block_number().await {
            Ok(latest) => {
                info!("Current blockchain block: {}", latest);
                // Start from the configured block or the current block
                self.current_block = self.start_block.min(latest.as_u64());
            }
            Err(e) => {
                error!("Failed to get current block number: {}", e);
                return Err(AppError::Blockchain(format!("Failed to get block number: {}", e)));
            }
        }

        let mut ticker = interval(self.poll_interval);

        loop {
            ticker.tick().await;

            if let Err(e) = self.sync_blocks().await {
                error!("Error syncing blocks: {}", e);
            }
        }
    }

    /// Sync blocks from current to latest
    async fn sync_blocks(&mut self) -> Result<(), AppError> {
        let latest_block = match self.provider.get_block_number().await {
            Ok(block) => block.as_u64(),
            Err(e) => {
                error!("Failed to get latest block: {}", e);
                return Err(AppError::Blockchain(format!("Failed to get latest block: {}", e)));
            }
        };

        if latest_block > self.current_block {
            info!(
                "Syncing blocks from {} to {}",
                self.current_block,
                latest_block
            );

            // Process in chunks to avoid RPC limits
            let chunk_size = 1000u64;
            let mut from = self.current_block;
            let mut to = (from + chunk_size).min(latest_block);

            while from <= latest_block {
                match self.index_block_range(from, to).await {
                    Ok(_) => {
                        from = to + 1;
                        to = (from + chunk_size).min(latest_block);
                        self.current_block = from;
                    }
                    Err(e) => {
                        error!("Error indexing blocks {}-{}: {}", from, to, e);
                        // Wait before retry
                        tokio::time::sleep(Duration::from_secs(5)).await;
                    }
                }
            }

            info!("Sync complete. Current block: {}", self.current_block);
        }

        Ok(())
    }

    /// Index a range of blocks
    async fn index_block_range(&self, from: u64, to: u64) -> Result<(), AppError> {
        // Get logs for all contracts
        let mut addresses = vec![];

        if let Some(ref token_addr) = self.config.udin_token_address {
            if let Ok(addr) = token_addr.parse() {
                addresses.push(addr);
            }
        }

        if let Some(ref bank_addr) = self.config.bank_contract_address {
            if let Ok(addr) = bank_addr.parse() {
                addresses.push(addr);
            }
        }

        if let Some(ref pool_addr) = self.config.investment_pool_address {
            if let Ok(addr) = pool_addr.parse() {
                addresses.push(addr);
            }
        }

        if addresses.is_empty() {
            // No contracts configured, skip indexing
            return Ok(());
        }

        let filter = Filter::new()
            .address(ValueOrArray::Array(addresses))
            .from_block(from)
            .to_block(to);

        match self.provider.get_logs(&filter).await {
            Ok(logs) => {
                info!("Found {} events in blocks {}-{}", logs.len(), from, to);

                for log in logs {
                    if let Err(e) = self.process_log(log).await {
                        error!("Error processing log: {}", e);
                    }
                }
            }
            Err(e) => {
                warn!("Failed to get logs for blocks {}-{}: {}", from, to, e);
            }
        }

        Ok(())
    }

    /// Process a single log entry
    async fn process_log(&self, log: Log) -> Result<(), AppError> {
        // Get the event signature from topics[0]
        if log.topics.is_empty() {
            return Ok(());
        }

        let event_signature = log.topics[0];

        // Get block timestamp
        let block = self
            .provider
            .get_block(log.block_number.unwrap_or_default())
            .await?
            .ok_or_else(|| AppError::NotFound("Block not found".to_string()))?;

        let block_timestamp = block.timestamp;

        // Parse the event based on signature
        let indexed_event = self.parse_event(&log, event_signature, block_timestamp.as_u64())?;

        // Process the event
        self.processor.process_event(&indexed_event).await?;

        Ok(())
    }

    /// Parse a log into an indexed event
    fn parse_event(
        &self,
        log: &Log,
        event_signature: H256,
        block_timestamp: u64,
    ) -> Result<super::IndexedEvent, AppError> {
        use ethers::utils::keccak256;

        // Note: This is a simplified version. In production, you'd use ethers-rs
        // AbiEncoder/AbiDecoder for proper event parsing

        let event_signatures = [
            ("Transfer", "Transfer(address,address,uint256)"),
            ("FaucetClaimed", "FaucetClaimed(address,uint256,uint256)"),
            ("Deposited", "Deposited(address,uint256,uint256)"),
            ("Withdrawn", "Withdrawn(address,uint256,uint256)"),
            ("Staked", "Staked(address,uint256,uint256,uint256)"),
            ("Unstaked", "Unstaked(address,uint256,uint256,uint256)"),
            ("ProfitDistributed", "ProfitDistributed(address,uint256,uint256,uint256)"),
            ("ProfitClaimed", "ProfitClaimed(address,uint256,uint256,uint256)"),
        ];

        let event_name = event_signatures
            .iter()
            .find(|(_, sig)| H256::from(keccak256(sig.as_bytes())) == event_signature)
            .map(|(name, _)| name.to_string())
            .unwrap_or_else(|| "Unknown".to_string());

        // For MVP, we're storing raw data. In production, use proper ABI decoding
        Ok(super::IndexedEvent {
            tx_hash: log.transaction_hash.unwrap_or_default(),
            block_number: log.block_number.unwrap_or_default().as_u64(),
            block_timestamp,
            contract_address: log.address,
            event_name,
            data: super::EventData::TokenTransfer {
                from: ethers::types::Address::zero(),
                to: ethers::types::Address::zero(),
                value: ethers::types::U256::zero(),
            },
        })
    }
}
