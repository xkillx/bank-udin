use super::{PaginationQuery, Repository};
use axum::{extract::{Path, Query, State}, Json};
use crate::{
    api::responses::{ApiResponse, TransactionsResponse},
    error::AppError,
};

/// Get transaction history for an address
///
/// GET /api/v1/transactions/{address}
pub async fn get_user_transactions(
    State(repository): State<Repository>,
    Path(address): Path<String>,
    Query(pagination): Query<PaginationQuery>,
) -> Result<Json<ApiResponse<TransactionsResponse>>, AppError> {
    // Validate address format (basic check)
    if !address.starts_with("0x") || address.len() != 42 {
        return Err(AppError::BadRequest("Invalid Ethereum address format".to_string()));
    }

    let limit = pagination.limit();
    let offset = pagination.offset();

    let repo = Repository::new(repository.get_pool().clone());
    let (transactions, total) = repo.get_transactions_by_address(&address, limit, offset).await?;

    let response = TransactionsResponse {
        pagination: crate::api::responses::Pagination {
            total,
            limit,
            offset,
            has_more: offset + limit < total,
        },
        transactions,
    };

    Ok(Json(ApiResponse::success(response)))
}
