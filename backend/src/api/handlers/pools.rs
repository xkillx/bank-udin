use super::{PaginationQuery, Repository};
use axum::{extract::{Query, State}, Json};
use crate::{
    api::responses::{ApiResponse, PoolStatsResponse, RecentActivityResponse},
    error::AppError,
};

/// Get pool statistics
///
/// GET /api/v1/pool/stats
pub async fn get_pool_stats(
    State(repository): State<Repository>,
) -> Result<Json<ApiResponse<PoolStatsResponse>>, AppError> {
    let repo = Repository::new(repository.get_pool().clone());
    let stats = repo.get_pool_stats().await?;

    let response = PoolStatsResponse { stats };

    Ok(Json(ApiResponse::success(response)))
}

/// Get recent activity
///
/// GET /api/v1/activity/recent
pub async fn get_recent_activity(
    State(repository): State<Repository>,
    Query(pagination): Query<PaginationQuery>,
) -> Result<Json<ApiResponse<RecentActivityResponse>>, AppError> {
    let limit = pagination.limit();

    let repo = Repository::new(repository.get_pool().clone());
    let activity = repo.get_recent_activity(limit).await?;

    let response = RecentActivityResponse { activity };

    Ok(Json(ApiResponse::success(response)))
}
