use super::metrics::{IndexerMetrics, MetricsSnapshot};
use super::processor::EventProcessor;
use super::parser::{parse_log, ContractType};
use crate::config::PolygonConfig;
use crate::db::IndexerRepository;
use crate::error::AppError;
use ethers::{
    providers::{Middleware, Provider, Http},
    types::{Address, Filter, Log, ValueOrArray},
};
use std::collections::HashMap;
use std::time::{Duration, Instant};
use tokio::time::interval;
use tracing::{info, warn, error};

/// Maximum number of retries for failed RPC calls
const MAX_RETRIES: u32 = 3;

/// Base delay for exponential backoff (in seconds)
const BASE_RETRY_DELAY_SECS: u64 = 5;

/// Event indexer - polls blockchain for new events
pub struct EventIndexer {
    provider: Provider<Http>,
    processor: EventProcessor,
    indexer_repo: IndexerRepository,
    metrics: IndexerMetrics,
    config: PolygonConfig,
    poll_interval: Duration,
    current_block: u64,
    contract_types: HashMap<Address, ContractType>,
}

impl EventIndexer {
    /// Create a new event indexer
    pub async fn new(
        rpc_url: &str,
        config: PolygonConfig,
        processor: EventProcessor,
        indexer_repo: IndexerRepository,
        start_block: u64,
        poll_interval_ms: u64,
    ) -> Result<Self, AppError> {
        let provider = Provider::<Http>::try_from(rpc_url)
            .map_err(|e| AppError::Blockchain(format!("Invalid RPC URL: {}", e)))?;

        // Build contract address mapping
        let mut contract_types = HashMap::new();

        if let Some(ref addr) = config.udin_token_address {
            if let Ok(address) = addr.parse() {
                contract_types.insert(address, ContractType::UdinToken);
                info!("Configured UDIN Token at: {}", addr);
            }
        }

        if let Some(ref addr) = config.bank_contract_address {
            if let Ok(address) = addr.parse() {
                contract_types.insert(address, ContractType::Bank);
                info!("Configured Bank Contract at: {}", addr);
            }
        }

        if let Some(ref addr) = config.investment_pool_address {
            if let Ok(address) = addr.parse() {
                contract_types.insert(address, ContractType::InvestmentPool);
                info!("Configured Investment Pool at: {}", addr);
            }
        }

        if contract_types.is_empty() {
            warn!("No contracts configured for indexing");
        }

        Ok(Self {
            provider,
            processor,
            indexer_repo,
            metrics: IndexerMetrics::new(),
            config,
            poll_interval: Duration::from_millis(poll_interval_ms),
            current_block: start_block,
            contract_types,
        })
    }

    /// Run the indexer (blocking)
    pub async fn run(&mut self) -> Result<(), AppError> {
        info!("Starting event indexer from block {}", self.current_block);
        info!("Metrics tracking enabled");

        // Load last indexed block from database
        if let Ok(last_block) = self.indexer_repo.get_last_indexed_block().await {
            if last_block > 0 {
                info!("Resuming from block: {}", last_block);
                self.current_block = last_block + 1;
            }
        }

        // Get the current block number from blockchain with retry
        let latest_block = self.get_block_number_with_retry().await?;
        info!("Current blockchain block: {}", latest_block);
        self.current_block = self.current_block.min(latest_block);

        let mut ticker = interval(self.poll_interval);

        // Log metrics summary every 10 syncs
        let mut metrics_log_counter = 0;

        loop {
            ticker.tick().await;

            match self.sync_blocks_with_retry().await {
                Ok(_) => {
                    metrics_log_counter += 1;
                    if metrics_log_counter >= 10 {
                        self.metrics.log_summary();
                        metrics_log_counter = 0;
                    }
                }
                Err(e) => {
                    error!("Error syncing blocks: {}", e);
                    // Metrics logging on error
                    self.metrics.log_summary();
                }
            }
        }
    }

    /// Sync blocks from current to latest with retry logic
    async fn sync_blocks_with_retry(&mut self) -> Result<(), AppError> {
        let start_time = Instant::now();

        match self.sync_blocks().await {
            Ok(blocks_synced) => {
                // Record successful sync
                let duration_ms = start_time.elapsed().as_millis() as u64;
                self.metrics.record_sync_duration(duration_ms);

                if blocks_synced > 0 {
                    info!(
                        "Successfully synced {} blocks in {}ms",
                        blocks_synced, duration_ms
                    );
                }
            }
            Err(e) => {
                error!("Failed to sync blocks: {}", e);
                return Err(e);
            }
        }

        Ok(())
    }

    /// Sync blocks from current to latest
    async fn sync_blocks(&mut self) -> Result<u64, AppError> {
        let latest_block = self.get_block_number_with_retry().await?;

        if latest_block < self.current_block {
            return Ok(0);
        }

        let to = (self.current_block + 1000).min(latest_block);

        info!(
            "Syncing blocks from {} to {} ({} blocks to process)",
            self.current_block,
            to,
            to - self.current_block + 1
        );

        // Index block range
        let events_processed = self.index_block_range(self.current_block, to).await?;

        // Update indexer state
        if let Err(e) = self.indexer_repo.update_last_indexed_block(to).await {
            warn!("Failed to update indexer state: {}", e);
        }

        // Record metrics
        let blocks_synced = to - self.current_block + 1;
        self.metrics.record_blocks(blocks_synced);

        self.current_block = to + 1;

        Ok(blocks_synced)
    }

    /// Get current block number with retry logic
    async fn get_block_number_with_retry(&self) -> Result<u64, AppError> {
        let mut retries = 0;

        loop {
            match self.provider.get_block_number().await {
                Ok(block) => return Ok(block.as_u64()),
                Err(e) => {
                    retries += 1;

                    if retries >= MAX_RETRIES {
                        return Err(AppError::Blockchain(format!(
                            "Failed to get block number after {} retries: {}",
                            MAX_RETRIES, e
                        )));
                    }

                    let delay = BASE_RETRY_DELAY_SECS * (1 << retries); // Exponential backoff
                    warn!(
                        "Retry {}/{}: Failed to get block number, retrying in {}s",
                        retries, MAX_RETRIES, delay
                    );

                    tokio::time::sleep(Duration::from_secs(delay)).await;
                }
            }
        }
    }

    /// Index a range of blocks
    async fn index_block_range(&self, from: u64, to: u64) -> Result<u64, AppError> {
        let addresses: Vec<Address> = self.contract_types
            .keys()
            .copied()
            .collect();

        if addresses.is_empty() {
            warn!("No contracts configured for indexing");
            return Ok(0);
        }

        let filter = Filter::new()
            .address(ValueOrArray::Array(addresses))
            .from_block(from)
            .to_block(to);

        let logs = self.provider.get_logs(&filter).await?;

        if logs.is_empty() {
            info!("No events found in blocks {}-{}", from, to);
            return Ok(0);
        }

        info!("Found {} events in blocks {}-{}", logs.len(), from, to);

        // Get block timestamps in batch to avoid repeated RPC calls
        let mut block_timestamps: HashMap<u64, u64> = HashMap::new();
        for log in &logs {
            let block_num = log.block_number.unwrap_or_default().as_u64();
            if !block_timestamps.contains_key(&block_num) {
                if let Ok(Some(block)) = self.provider.get_block(block_num).await {
                    block_timestamps.insert(block_num, block.timestamp.as_u64());
                }
            }
        }

        // Process each log
        let mut processed_count = 0;
        let mut failed_count = 0;

        for log in logs {
            match self.process_log(&log, &block_timestamps).await {
                Ok(_) => processed_count += 1,
                Err(e) => {
                    error!("Error processing log: {}", e);
                    failed_count += 1;
                }
            }
        }

        // Record metrics
        self.metrics.record_success(); // Count this as a successful batch operation

        info!(
            "Processed {} events successfully, {} failed",
            processed_count,
            failed_count
        );

        Ok(processed_count)
    }

    /// Process a single log entry
    async fn process_log(
        &self,
        log: &Log,
        block_timestamps: &HashMap<u64, u64>,
    ) -> Result<(), AppError> {
        // Validate log structure
        if log.topics.is_empty() {
            return Ok(());
        }

        let block_num = log.block_number.unwrap_or_default().as_u64();
        let block_timestamp = block_timestamps
            .get(&block_num)
            .copied()
            .unwrap_or(0);

        // Determine contract type
        let contract_type = self.contract_types
            .get(&log.address)
            .ok_or_else(|| AppError::BadRequest(format!("Unknown contract address: {:?}", log.address)))?;

        // Parse event using ABI decoding
        let indexed_event = parse_log(log, contract_type, block_timestamp)?;

        // Store raw event in blockchain_events table
        if let Err(e) = self.indexer_repo.insert_raw_event(log, block_timestamp, &indexed_event).await {
            warn!("Failed to store raw event: {}", e);
        }

        // Process event (insert into derived tables)
        self.processor.process_event(&indexed_event).await?;

        Ok(())
    }

    /// Get a snapshot of the current indexer metrics
    pub fn get_metrics(&self) -> MetricsSnapshot {
        self.metrics.get_snapshot()
    }

    /// Get a reference to the metrics instance (for advanced use)
    pub fn metrics(&self) -> &IndexerMetrics {
        &self.metrics
    }
}
