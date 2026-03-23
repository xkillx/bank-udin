use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Instant;

/// Performance and health metrics for the event indexer
///
/// This struct tracks various metrics about the indexer's performance
/// and health, using atomic operations for thread-safe access.
#[derive(Debug)]
pub struct IndexerMetrics {
    /// Total number of events successfully processed
    pub events_processed: AtomicU64,

    /// Total number of events that failed to process
    pub events_failed: AtomicU64,

    /// Total number of blocks indexed
    pub blocks_indexed: AtomicU64,

    /// Last sync duration in milliseconds
    pub last_sync_duration_ms: AtomicU64,

    /// Total number of sync operations performed
    pub sync_count: AtomicU64,

    /// Timestamp when metrics were last reset
    pub metrics_started_at: Instant,
}

impl IndexerMetrics {
    /// Create a new metrics instance
    pub fn new() -> Self {
        Self {
            events_processed: AtomicU64::new(0),
            events_failed: AtomicU64::new(0),
            blocks_indexed: AtomicU64::new(0),
            last_sync_duration_ms: AtomicU64::new(0),
            sync_count: AtomicU64::new(0),
            metrics_started_at: Instant::now(),
        }
    }

    /// Record a successfully processed event
    pub fn record_success(&self) {
        self.events_processed.fetch_add(1, Ordering::Relaxed);
    }

    /// Record a failed event processing
    pub fn record_failure(&self) {
        self.events_failed.fetch_add(1, Ordering::Relaxed);
    }

    /// Record blocks that were indexed
    pub fn record_blocks(&self, count: u64) {
        self.blocks_indexed.fetch_add(count, Ordering::Relaxed);
    }

    /// Record the duration of a sync operation
    pub fn record_sync_duration(&self, duration_ms: u64) {
        self.last_sync_duration_ms.store(duration_ms, Ordering::Relaxed);
        self.sync_count.fetch_add(1, Ordering::Relaxed);
    }

    /// Get a snapshot of all current metrics
    pub fn get_snapshot(&self) -> MetricsSnapshot {
        MetricsSnapshot {
            events_processed: self.events_processed.load(Ordering::Relaxed),
            events_failed: self.events_failed.load(Ordering::Relaxed),
            blocks_indexed: self.blocks_indexed.load(Ordering::Relaxed),
            last_sync_duration_ms: self.last_sync_duration_ms.load(Ordering::Relaxed),
            sync_count: self.sync_count.load(Ordering::Relaxed),
            uptime_seconds: self.metrics_started_at.elapsed().as_secs(),
        }
    }

    /// Get the success rate as a percentage (0.0 to 100.0)
    pub fn success_rate(&self) -> f64 {
        let processed = self.events_processed.load(Ordering::Relaxed);
        let failed = self.events_failed.load(Ordering::Relaxed);
        let total = processed + failed;

        if total == 0 {
            100.0
        } else {
            (processed as f64 / total as f64) * 100.0
        }
    }

    /// Get the average sync duration in milliseconds
    pub fn avg_sync_duration_ms(&self) -> f64 {
        let total_duration = self.last_sync_duration_ms.load(Ordering::Relaxed);
        let sync_count = self.sync_count.load(Ordering::Relaxed);

        if sync_count == 0 {
            0.0
        } else {
            total_duration as f64 / sync_count as f64
        }
    }

    /// Reset all metrics to zero
    pub fn reset(&self) {
        self.events_processed.store(0, Ordering::Relaxed);
        self.events_failed.store(0, Ordering::Relaxed);
        self.blocks_indexed.store(0, Ordering::Relaxed);
        self.last_sync_duration_ms.store(0, Ordering::Relaxed);
        self.sync_count.store(0, Ordering::Relaxed);
    }

    /// Log a summary of current metrics
    pub fn log_summary(&self) {
        let snapshot = self.get_snapshot();
        tracing::info!(
            "Indexer Metrics: {} events processed, {} failed, {} blocks indexed, {} syncs, {:.2}% success rate, uptime: {}s",
            snapshot.events_processed,
            snapshot.events_failed,
            snapshot.blocks_indexed,
            snapshot.sync_count,
            self.success_rate(),
            snapshot.uptime_seconds
        );
    }
}

impl Default for IndexerMetrics {
    fn default() -> Self {
        Self::new()
    }
}

/// A snapshot of the indexer metrics at a point in time
#[derive(Debug, Clone)]
pub struct MetricsSnapshot {
    /// Total events successfully processed
    pub events_processed: u64,

    /// Total events that failed to process
    pub events_failed: u64,

    /// Total blocks indexed
    pub blocks_indexed: u64,

    /// Last sync duration in milliseconds
    pub last_sync_duration_ms: u64,

    /// Total number of sync operations
    pub sync_count: u64,

    /// Uptime in seconds since metrics were created
    pub uptime_seconds: u64,
}

impl MetricsSnapshot {
    /// Get the total number of events (processed + failed)
    pub fn total_events(&self) -> u64 {
        self.events_processed + self.events_failed
    }

    /// Get the success rate as a percentage (0.0 to 100.0)
    pub fn success_rate(&self) -> f64 {
        let total = self.total_events();

        if total == 0 {
            100.0
        } else {
            (self.events_processed as f64 / total as f64) * 100.0
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_metrics_recording() {
        let metrics = IndexerMetrics::new();

        // Record some events
        metrics.record_success();
        metrics.record_success();
        metrics.record_failure();
        metrics.record_blocks(100);

        let snapshot = metrics.get_snapshot();

        assert_eq!(snapshot.events_processed, 2);
        assert_eq!(snapshot.events_failed, 1);
        assert_eq!(snapshot.blocks_indexed, 100);
        assert_eq!(snapshot.total_events(), 3);
    }

    #[test]
    fn test_success_rate() {
        let metrics = IndexerMetrics::new();

        // No events - should be 100%
        assert_eq!(metrics.success_rate(), 100.0);

        // 50% success rate
        metrics.record_success();
        metrics.record_failure();
        assert_eq!(metrics.success_rate(), 50.0);

        // 75% success rate
        metrics.record_success();
        metrics.record_success();
        assert_eq!(metrics.success_rate(), 75.0);
    }

    #[test]
    fn test_metrics_reset() {
        let metrics = IndexerMetrics::new();

        metrics.record_success();
        metrics.record_blocks(50);

        metrics.reset();

        let snapshot = metrics.get_snapshot();
        assert_eq!(snapshot.events_processed, 0);
        assert_eq!(snapshot.blocks_indexed, 0);
    }
}
