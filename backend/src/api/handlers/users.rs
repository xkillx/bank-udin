use super::Repository;
use axum::{extract::{Path, State}, Json};
use crate::{
    api::responses::{ApiResponse, UserSummaryResponse},
    error::AppError,
};

/// Get user summary statistics
///
/// GET /api/v1/users/{address}/summary
pub async fn get_user_summary(
    State(repository): State<Repository>,
    Path(address): Path<String>,
) -> Result<Json<ApiResponse<UserSummaryResponse>>, AppError> {
    // Validate address format
    if !address.starts_with("0x") || address.len() != 42 {
        return Err(AppError::BadRequest("Invalid Ethereum address format".to_string()));
    }

    let repo = Repository::new(repository.get_pool().clone());
    let summary = repo.get_user_summary(&address).await?;

    let response = UserSummaryResponse { summary };

    Ok(Json(ApiResponse::success(response)))
}
