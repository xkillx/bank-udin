use chrono::{DateTime, NaiveDate, Utc};
use serde::Serialize;
use crate::db::models::{
    PoolStats, RecentActivity, Transaction, TransactionType, UserSummary,
};

/// Standard API response wrapper
#[derive(Debug, Serialize)]
pub struct ApiResponse<T> {
    pub data: T,
    pub status: String,
}

impl<T> ApiResponse<T> {
    pub fn success(data: T) -> Self {
        Self {
            data,
            status: "success".to_string(),
        }
    }
}

/// Paginated response
#[derive(Debug, Serialize)]
pub struct PaginatedResponse<T> {
    pub items: Vec<T>,
    pub pagination: Pagination,
}

#[derive(Debug, Serialize)]
pub struct Pagination {
    pub total: i64,
    pub limit: i64,
    pub offset: i64,
    pub has_more: bool,
}

impl<T> PaginatedResponse<T> {
    pub fn new(items: Vec<T>, total: i64, limit: i64, offset: i64) -> Self {
        let has_more = offset + limit < total;
        Self {
            items,
            pagination: Pagination {
                total,
                limit,
                offset,
                has_more,
            },
        }
    }
}

/// Health check response
#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: String,
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub service: String,
}

/// Transaction list response
#[derive(Debug, Serialize)]
pub struct TransactionsResponse {
    pub transactions: Vec<Transaction>,
    pub pagination: Pagination,
}

/// User summary response
#[derive(Debug, Serialize)]
pub struct UserSummaryResponse {
    pub summary: UserSummary,
}

/// Pool stats response
#[derive(Debug, Serialize)]
pub struct PoolStatsResponse {
    pub stats: PoolStats,
}

/// Recent activity response
#[derive(Debug, Serialize)]
pub struct RecentActivityResponse {
    pub activity: Vec<RecentActivity>,
}

// ============================================================================
// Dashboard Response Models
// ============================================================================

/// Dashboard statistics response
#[derive(Debug, Serialize)]
pub struct DashboardStatsResponse {
    pub stats: DashboardStats,
}

/// Overall dashboard statistics
#[derive(Debug, Serialize)]
pub struct DashboardStats {
    // User Metrics
    pub total_users: i64,
    pub active_users_24h: i64,
    pub new_users_24h: i64,

    // Transaction Metrics
    pub total_transactions: i64,
    pub transactions_24h: i64,
    pub total_volume: String,

    // Pool Metrics
    pub total_staked: String,
    pub pool_size: String,
    pub unique_stakers: i64,

    // Profit Metrics
    pub total_profit_distributed: String,
    pub profit_distributions_count: i64,

    // Faucet Metrics
    pub faucet_claims: i64,
    pub faucet_distributed: String,

    // Timestamp
    pub last_updated: DateTime<Utc>,
}

/// Time-series data response
#[derive(Debug, Serialize)]
pub struct TimeSeriesResponse {
    pub data: TimeSeriesData,
}

/// Time-series data for charts
#[derive(Debug, Serialize)]
pub struct TimeSeriesData {
    pub interval: String,
    pub metric: String,
    pub data_points: Vec<DataPoint>,
}

/// Single data point in a time series
#[derive(Debug, Serialize)]
pub struct DataPoint {
    pub timestamp: DateTime<Utc>,
    pub value: i64,
    pub label: String,
}

/// Transaction distribution response
#[derive(Debug, Serialize)]
pub struct TransactionDistributionResponse {
    pub distribution: TransactionDistribution,
}

/// Transaction type distribution
#[derive(Debug, Serialize)]
pub struct TransactionDistribution {
    pub distribution: Vec<TypeBreakdown>,
    pub total: i64,
}

/// Breakdown by transaction type
#[derive(Debug, Serialize)]
pub struct TypeBreakdown {
    pub transaction_type: TransactionType,
    pub count: i64,
    pub percentage: f64,
}

/// Top users response
#[derive(Debug, Serialize)]
pub struct TopUsersResponse {
    pub users: TopUsers,
}

/// Top users ranking
#[derive(Debug, Serialize)]
pub struct TopUsers {
    pub users: Vec<UserRanking>,
    pub sort_by: String,
}

/// Single user ranking
#[derive(Debug, Serialize)]
pub struct UserRanking {
    pub address: String,
    pub rank: i32,
    pub value: String,
    pub label: String,
}

// ============================================================================
// Report Response Models
// ============================================================================

/// User activity report response
#[derive(Debug, Serialize)]
pub struct UserActivityReportResponse {
    pub report: UserActivityReport,
}

/// User activity report
#[derive(Debug, Serialize)]
pub struct UserActivityReport {
    pub user_address: String,
    pub period: DatePeriod,
    pub summary: UserActivitySummary,
    pub daily_breakdown: Vec<DailyActivity>,
}

/// Date period for reports
#[derive(Debug, Serialize)]
pub struct DatePeriod {
    pub start: DateTime<Utc>,
    pub end: DateTime<Utc>,
}

/// User activity summary
#[derive(Debug, Serialize)]
pub struct UserActivitySummary {
    pub total_transactions: i64,
    pub total_volume: String,
    pub total_staked: String,
    pub total_profits_claimed: String,
    pub transaction_types: Vec<TransactionTypeCount>,
}

/// Transaction type count
#[derive(Debug, Serialize)]
pub struct TransactionTypeCount {
    pub transaction_type: TransactionType,
    pub count: i64,
}

/// Daily activity breakdown
#[derive(Debug, Serialize)]
pub struct DailyActivity {
    pub date: NaiveDate,
    pub transaction_count: i64,
    pub volume: String,
    pub activities: Vec<ActivityDetail>,
}

/// Activity detail
#[derive(Debug, Serialize)]
pub struct ActivityDetail {
    pub transaction_type: TransactionType,
    pub count: i64,
    pub volume: String,
}

/// Pool performance report response
#[derive(Debug, Serialize)]
pub struct PoolPerformanceReportResponse {
    pub report: PoolPerformanceReport,
}

/// Pool performance report
#[derive(Debug, Serialize)]
pub struct PoolPerformanceReport {
    pub period: DatePeriod,
    pub overview: PoolOverview,
    pub staking_trends: Vec<StakingTrend>,
    pub distributions: Vec<ProfitDistributionDetail>,
}

/// Pool overview
#[derive(Debug, Serialize)]
pub struct PoolOverview {
    pub starting_pool_size: String,
    pub ending_pool_size: String,
    pub growth_percentage: f64,
    pub new_stakes: i64,
    pub unstakes: i64,
    pub net_staking: String,
}

/// Staking trend data point
#[derive(Debug, Serialize)]
pub struct StakingTrend {
    pub date: NaiveDate,
    pub pool_size: String,
    pub staked: String,
    pub unstaked: String,
}

/// Profit distribution detail
#[derive(Debug, Serialize)]
pub struct ProfitDistributionDetail {
    pub distribution_id: Option<String>,
    pub amount: String,
    pub timestamp: DateTime<Utc>,
    pub pool_size_before: Option<String>,
}

/// Profit distribution report response
#[derive(Debug, Serialize)]
pub struct ProfitDistributionReportResponse {
    pub report: ProfitDistributionReport,
}

/// Profit distribution report
#[derive(Debug, Serialize)]
pub struct ProfitDistributionReport {
    pub period: DatePeriod,
    pub summary: ProfitSummary,
    pub distributions: Vec<DistributionWithClaims>,
}

/// Profit summary
#[derive(Debug, Serialize)]
pub struct ProfitSummary {
    pub total_distributed: String,
    pub total_claimed: String,
    pub unclaimed: String,
    pub distribution_count: i64,
    pub unique_claimers: i64,
    pub average_claim: String,
}

/// Distribution with claims
#[derive(Debug, Serialize)]
pub struct DistributionWithClaims {
    pub distribution_id: Option<String>,
    pub total_amount: String,
    pub claim_count: i64,
    pub claimed_amount: String,
    pub timestamp: DateTime<Utc>,
}

/// Faucet usage report response
#[derive(Debug, Serialize)]
pub struct FaucetUsageReportResponse {
    pub report: FaucetUsageReport,
}

/// Faucet usage report
#[derive(Debug, Serialize)]
pub struct FaucetUsageReport {
    pub period: DatePeriod,
    pub summary: FaucetSummary,
    pub breakdown: Vec<FaucetBreakdown>,
}

/// Faucet summary
#[derive(Debug, Serialize)]
pub struct FaucetSummary {
    pub total_claims: i64,
    pub total_distributed: String,
    pub unique_addresses: i64,
    pub average_claim: String,
}

/// Faucet breakdown by period
#[derive(Debug, Serialize)]
pub struct FaucetBreakdown {
    pub date: NaiveDate,
    pub claim_count: i64,
    pub amount: String,
    pub unique_addresses: i64,
}

// ============================================================================
// Real-Time Response Models
// ============================================================================

/// Live transaction feed response
#[derive(Debug, Serialize)]
pub struct LiveTransactionFeedResponse {
    pub feed: LiveTransactionFeed,
}

/// Live transaction feed
#[derive(Debug, Serialize)]
pub struct LiveTransactionFeed {
    pub transactions: Vec<Transaction>,
    pub last_updated: DateTime<Utc>,
}

/// Indexer status response
#[derive(Debug, Serialize)]
pub struct IndexerStatusResponse {
    pub status: IndexerStatus,
}

/// Indexer status
#[derive(Debug, Serialize)]
pub struct IndexerStatus {
    pub contracts: Vec<ContractIndexerStatus>,
    pub overall_status: String,
    pub last_block: i64,
}

/// Contract indexer status
#[derive(Debug, Serialize)]
pub struct ContractIndexerStatus {
    pub contract_name: String,
    pub contract_address: String,
    pub last_block: i64,
    pub sync_status: String,
    pub last_sync_at: Option<DateTime<Utc>>,
    pub error_message: Option<String>,
}

// ============================================================================
// Export Response Models
// ============================================================================

/// Export metadata response
#[derive(Debug, Serialize)]
pub struct ExportMetadataResponse {
    pub export: ExportMetadata,
}

/// Export metadata
#[derive(Debug, Serialize)]
pub struct ExportMetadata {
    pub report_type: String,
    pub format: String,
    pub record_count: i64,
    pub generated_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
}
