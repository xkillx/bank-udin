//! Dashboard API handlers
//!
//! Endpoints for dashboard statistics and analytics.

use super::{TimeSeriesQuery, TopEntitiesQuery};
use axum::{extract::{Query, State}, Json};
use crate::{
    api::responses::{
        ApiResponse, DashboardStatsResponse, TimeSeriesResponse,
        TransactionDistributionResponse, TopUsersResponse,
        DashboardStats, TimeSeriesData, DataPoint, TransactionDistribution,
        TypeBreakdown, TopUsers, UserRanking,
    },
    db::dashboard_repository::{DashboardRepository, DashboardStatsData, TimeSeriesDataPoint, TransactionTypeBreakdown, UserRankingData},
    db::repository::Repository,
    error::AppError,
};

/// Get overall dashboard statistics
///
/// GET /api/v1/dashboard/stats
pub async fn get_dashboard_stats(
    State(repository): State<Repository>,
) -> Result<Json<ApiResponse<DashboardStatsResponse>>, AppError> {
    let dashboard_repo = DashboardRepository::new(repository.get_pool().clone());
    let stats_data = dashboard_repo.get_dashboard_stats().await?;

    let stats = DashboardStats {
        total_users: stats_data.total_users,
        active_users_24h: stats_data.active_users_24h,
        new_users_24h: stats_data.new_users_24h,
        total_transactions: stats_data.total_transactions,
        transactions_24h: stats_data.transactions_24h,
        total_volume: stats_data.total_volume,
        total_staked: stats_data.total_staked,
        pool_size: stats_data.pool_size,
        unique_stakers: stats_data.unique_stakers,
        total_profit_distributed: stats_data.total_profit_distributed,
        profit_distributions_count: stats_data.profit_distributions_count,
        faucet_claims: stats_data.faucet_claims,
        faucet_distributed: stats_data.faucet_distributed,
        last_updated: stats_data.last_updated,
    };

    let response = DashboardStatsResponse { stats };

    Ok(Json(ApiResponse::success(response)))
}

/// Get time-series data for charts
///
/// GET /api/v1/dashboard/timeseries
pub async fn get_timeseries_data(
    State(repository): State<Repository>,
    Query(params): Query<TimeSeriesQuery>,
) -> Result<Json<ApiResponse<TimeSeriesResponse>>, AppError> {
    let dashboard_repo = DashboardRepository::new(repository.get_pool().clone());

    let interval = params.interval();
    let period = params.period();
    let metric = params.metric();

    let data_points = dashboard_repo
        .get_timeseries_data(&interval, period, &metric)
        .await?;

    let data = TimeSeriesData {
        interval,
        metric,
        data_points: data_points
            .into_iter()
            .map(|dp| DataPoint {
                timestamp: dp.timestamp,
                value: dp.value,
                label: dp.label,
            })
            .collect(),
    };

    let response = TimeSeriesResponse { data };

    Ok(Json(ApiResponse::success(response)))
}

/// Get transaction distribution by type
///
/// GET /api/v1/dashboard/transaction-distribution
pub async fn get_transaction_distribution(
    State(repository): State<Repository>,
) -> Result<Json<ApiResponse<TransactionDistributionResponse>>, AppError> {
    let dashboard_repo = DashboardRepository::new(repository.get_pool().clone());
    let breakdowns = dashboard_repo.get_transaction_distribution().await?;

    let total: i64 = breakdowns.iter().map(|b| b.count).sum();

    let distribution = TransactionDistribution {
        distribution: breakdowns
            .into_iter()
            .map(|b| TypeBreakdown {
                transaction_type: b.transaction_type,
                count: b.count,
                percentage: b.percentage,
            })
            .collect(),
        total,
    };

    let response = TransactionDistributionResponse { distribution };

    Ok(Json(ApiResponse::success(response)))
}

/// Get top users by various metrics
///
/// GET /api/v1/dashboard/top-users
pub async fn get_top_users(
    State(repository): State<Repository>,
    Query(params): Query<TopEntitiesQuery>,
) -> Result<Json<ApiResponse<TopUsersResponse>>, AppError> {
    let dashboard_repo = DashboardRepository::new(repository.get_pool().clone());

    let limit = params.limit();
    let sort_by = params.sort_by();

    let rankings = dashboard_repo.get_top_users(limit, &sort_by).await?;

    let users = TopUsers {
        users: rankings
            .into_iter()
            .map(|r| UserRanking {
                address: r.address,
                rank: r.rank,
                value: r.value,
                label: r.label,
            })
            .collect(),
        sort_by,
    };

    let response = TopUsersResponse { users };

    Ok(Json(ApiResponse::success(response)))
}
