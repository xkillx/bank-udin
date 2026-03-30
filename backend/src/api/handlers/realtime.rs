//! Real-time API handlers
//!
//! Endpoints for live transaction feeds and system status.

use super::PaginationQuery;
use axum::{extract::{Query, State}, Json};
use crate::{
    api::responses::{
        ApiResponse, LiveTransactionFeedResponse, IndexerStatusResponse,
        LiveTransactionFeed, IndexerStatus, ContractIndexerStatus,
    },
    db::dashboard_repository::DashboardRepository,
    db::models::Transaction,
    db::repository::Repository,
    error::AppError,
};

/// Get live transaction feed
///
/// GET /api/v1/realtime/transactions
///
/// Query parameters:
/// - limit: number of transactions to return (default: 20, max: 100)
/// - types: comma-separated list of transaction types (optional)
pub async fn get_live_transactions(
    State(repository): State<Repository>,
    Query(mut pagination): Query<PaginationQuery>,
) -> Result<Json<ApiResponse<LiveTransactionFeedResponse>>, AppError> {
    // Limit to max 100 for live feed
    let limit = pagination.limit().min(100);

    let dashboard_repo = DashboardRepository::new(repository.get_pool().clone());
    let transactions = dashboard_repo.get_live_transactions(limit, None).await?;

    use chrono::Utc;
    let feed = LiveTransactionFeed {
        transactions,
        last_updated: Utc::now(),
    };

    let response = LiveTransactionFeedResponse { feed };

    Ok(Json(ApiResponse::success(response)))
}

/// Get indexer status for all contracts
///
/// GET /api/v1/realtime/indexer-status
pub async fn get_indexer_status(
    State(repository): State<Repository>,
) -> Result<Json<ApiResponse<IndexerStatusResponse>>, AppError> {
    let dashboard_repo = DashboardRepository::new(repository.get_pool().clone());
    let states = dashboard_repo.get_all_indexer_states().await?;

    let last_block = states
        .iter()
        .map(|s| s.last_block_number)
        .max()
        .unwrap_or(0);

    // Determine overall status
    let overall_status = if states.iter().all(|s| s.sync_status == "synced") {
        "synced".to_string()
    } else if states.iter().any(|s| s.sync_status == "error") {
        "error".to_string()
    } else {
        "syncing".to_string()
    };

    let contracts = states
        .into_iter()
        .map(|s| ContractIndexerStatus {
            contract_name: s.contract_name,
            contract_address: s.contract_address,
            last_block: s.last_block_number,
            sync_status: s.sync_status,
            last_sync_at: s.last_sync_at,
            error_message: s.error_message,
        })
        .collect();

    let status = IndexerStatus {
        contracts,
        overall_status,
        last_block,
    };

    let response = IndexerStatusResponse { status };

    Ok(Json(ApiResponse::success(response)))
}
