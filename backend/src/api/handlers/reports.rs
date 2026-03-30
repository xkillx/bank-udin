//! Reports API handlers
//!
//! Endpoints for generating various reports and analytics.

use super::ReportFiltersQuery;
use axum::{extract::{Query, State}, Json};
use sqlx::Row;
use crate::{
    api::responses::{
        ApiResponse, FaucetUsageReportResponse, PoolPerformanceReportResponse,
        FaucetUsageReport, FaucetSummary, FaucetBreakdown, DatePeriod,
    },
    db::repository::Repository,
    error::AppError,
};

/// Get faucet usage report
///
/// GET /api/v1/reports/faucet-usage
pub async fn get_faucet_usage_report(
    State(repository): State<Repository>,
    Query(filters): Query<ReportFiltersQuery>,
) -> Result<Json<ApiResponse<FaucetUsageReportResponse>>, AppError> {
    let pool = repository.get_pool();

    // Default period: last 30 days
    let end_date = chrono::Utc::now();
    let start_date = end_date - chrono::Duration::days(30);

    let group_by = filters.group_by();

    // Get summary data
    let summary_row = sqlx::query(
        r#"
        SELECT
            COUNT(*) as total_claims,
            COALESCE(SUM(CAST(amount AS NUMERIC)), 0) as total_distributed,
            COUNT(DISTINCT user_address) as unique_addresses,
            COALESCE(AVG(CAST(amount AS NUMERIC)), 0) as average_claim
        FROM faucet_claims
        WHERE created_at >= $1 AND created_at <= $2
        "#,
    )
    .bind(start_date)
    .bind(end_date)
    .fetch_one(pool)
    .await?;

    let summary = FaucetSummary {
        total_claims: summary_row.try_get("total_claims").unwrap_or(0),
        total_distributed: summary_row.try_get("total_distributed").unwrap_or_else(|_| "0".to_string()),
        unique_addresses: summary_row.try_get("unique_addresses").unwrap_or(0),
        average_claim: summary_row.try_get("average_claim").unwrap_or_else(|_| "0".to_string()),
    };

    // Get breakdown data
    let truncate_unit = match group_by.as_str() {
        "week" => "week",
        "month" => "month",
        _ => "day",
    };

    let breakdown_rows = sqlx::query(
        &format!(
            r#"
            SELECT
                date_trunc('{}', created_at)::date as date,
                COUNT(*) as claim_count,
                COALESCE(SUM(CAST(amount AS NUMERIC)), 0) as amount,
                COUNT(DISTINCT user_address) as unique_addresses
            FROM faucet_claims
            WHERE created_at >= $1 AND created_at <= $2
            GROUP BY date_trunc('{}', created_at)::date
            ORDER BY date ASC
            "#,
            truncate_unit, truncate_unit
        )
    )
    .bind(start_date)
    .bind(end_date)
    .fetch_all(pool)
    .await?;

    let breakdown = breakdown_rows
        .into_iter()
        .map(|row| {
            Ok(FaucetBreakdown {
                date: row.try_get("date")?,
                claim_count: row.try_get("claim_count").unwrap_or(0),
                amount: row.try_get("amount").unwrap_or_else(|_| "0".to_string()),
                unique_addresses: row.try_get("unique_addresses").unwrap_or(0),
            })
        })
        .collect::<Result<Vec<_>, AppError>>()?;

    let period = DatePeriod { start: start_date, end: end_date };

    let report = FaucetUsageReport { period, summary, breakdown };

    let response = FaucetUsageReportResponse { report };

    Ok(Json(ApiResponse::success(response)))
}

/// Get pool performance report
///
/// GET /api/v1/reports/pool-performance
pub async fn get_pool_performance_report(
    State(repository): State<Repository>,
    Query(filters): Query<ReportFiltersQuery>,
) -> Result<Json<ApiResponse<PoolPerformanceReportResponse>>, AppError> {
    let pool = repository.get_pool();

    // Default period: last 30 days
    let end_date = chrono::Utc::now();
    let start_date = end_date - chrono::Duration::days(30);

    // Get overview data
    let overview_row = sqlx::query(
        r#"
        WITH pool_stats AS (
            SELECT
                (SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM stakes WHERE created_at < $1) as starting_size,
                (SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM stakes WHERE is_active = true AND created_at <= $2) as ending_size,
                (SELECT COUNT(*) FROM stakes WHERE created_at >= $1 AND created_at <= $2) as new_stakes,
                (SELECT COUNT(*) FROM unstakes WHERE created_at >= $1 AND created_at <= $2) as unstakes_count
        )
        SELECT
            starting_size,
            ending_size,
            new_stakes,
            unstakes_count,
            CASE WHEN starting_size > 0 THEN ((ending_size - starting_size) / starting_size) * 100 ELSE 0 END as growth_percentage,
            COALESCE((SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM stakes WHERE created_at >= $1 AND created_at <= $2), 0) -
            COALESCE((SELECT COALESCE(SUM(CAST(amount AS NUMERIC)), 0) FROM unstakes WHERE created_at >= $1 AND created_at <= $2), 0) as net_staking
        FROM pool_stats
        "#,
    )
    .bind(start_date)
    .bind(end_date)
    .fetch_one(pool)
    .await?;

    use crate::api::responses::{PoolPerformanceReport, PoolOverview, DatePeriod};

    let overview = PoolOverview {
        starting_pool_size: overview_row.try_get("starting_size").unwrap_or_else(|_| "0".to_string()),
        ending_pool_size: overview_row.try_get("ending_size").unwrap_or_else(|_| "0".to_string()),
        growth_percentage: overview_row.try_get("growth_percentage").unwrap_or(0.0),
        new_stakes: overview_row.try_get("new_stakes").unwrap_or(0),
        unstakes: overview_row.try_get("unstakes_count").unwrap_or(0),
        net_staking: overview_row.try_get("net_staking").unwrap_or_else(|_| "0".to_string()),
    };

    let period = DatePeriod { start: start_date, end: end_date };

    // For now, return empty trends and distributions
    let report = PoolPerformanceReport {
        period,
        overview,
        staking_trends: vec![],
        distributions: vec![],
    };

    use crate::api::responses::PoolPerformanceReportResponse;

    let response = PoolPerformanceReportResponse { report };

    Ok(Json(ApiResponse::success(response)))
}
