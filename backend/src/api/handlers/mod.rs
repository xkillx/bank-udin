use serde::Deserialize;

use crate::db::repository::Repository;

pub mod health;
pub mod transactions;
pub mod users;
pub mod pools;

/// Query parameters for pagination
#[derive(Debug, Deserialize)]
pub struct PaginationQuery {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

impl PaginationQuery {
    pub fn limit(&self) -> i64 {
        self.limit.unwrap_or(50).min(500) // Max 500
    }

    pub fn offset(&self) -> i64 {
        self.offset.unwrap_or(0)
    }
}
