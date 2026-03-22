use serde::Serialize;
use crate::db::models::{PoolStats, RecentActivity, Transaction, UserSummary};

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
