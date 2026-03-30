use serde::Deserialize;

use crate::db::repository::Repository;

pub mod dashboard;
pub mod exports;
pub mod health;
pub mod realtime;
pub mod reports;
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

/// Query parameters for time-series data
#[derive(Debug, Deserialize)]
pub struct TimeSeriesQuery {
    pub interval: Option<String>, // hour, day, week, month
    pub period: Option<i64>,      // number of periods (default: 30, max: 365)
    pub metric: Option<String>,   // transactions, volume, users, stakes, profits
}

impl TimeSeriesQuery {
    pub fn interval(&self) -> String {
        self.interval.as_ref().unwrap_or(&"day".to_string()).clone()
    }

    pub fn period(&self) -> i64 {
        self.period.unwrap_or(30).min(365)
    }

    pub fn metric(&self) -> String {
        self.metric.as_ref().unwrap_or(&"transactions".to_string()).clone()
    }
}

/// Query parameters for date range filtering
#[derive(Debug, Deserialize)]
pub struct DateRangeQuery {
    pub start_date: Option<String>,  // ISO 8601 date string
    pub end_date: Option<String>,    // ISO 8601 date string
    pub group_by: Option<String>,    // day, week, month
}

impl DateRangeQuery {
    pub fn group_by(&self) -> String {
        self.group_by.as_ref().unwrap_or(&"day".to_string()).clone()
    }
}

/// Query parameters for top entities ranking
#[derive(Debug, Deserialize)]
pub struct TopEntitiesQuery {
    pub limit: Option<i64>,          // 1-100 (default: 10)
    pub sort_by: Option<String>,     // transactions, volume, stakes, profits
}

impl TopEntitiesQuery {
    pub fn limit(&self) -> i64 {
        self.limit.unwrap_or(10).min(100).max(1)
    }

    pub fn sort_by(&self) -> String {
        self.sort_by.as_ref().unwrap_or(&"transactions".to_string()).clone()
    }
}

/// Query parameters for report filtering
#[derive(Debug, Deserialize)]
pub struct ReportFiltersQuery {
    pub start_date: Option<String>,      // ISO 8601 date string
    pub end_date: Option<String>,        // ISO 8601 date string
    pub address: Option<String>,         // User address
    pub group_by: Option<String>,        // day, week, month
    pub include_claims: Option<bool>,    // Include claim details
}

impl ReportFiltersQuery {
    pub fn group_by(&self) -> String {
        self.group_by.as_ref().unwrap_or(&"day".to_string()).clone()
    }

    pub fn include_claims(&self) -> bool {
        self.include_claims.unwrap_or(true)
    }
}
