use axum::Json;
use crate::api::responses::HealthResponse;
use chrono::Utc;

/// Health check endpoint
pub async fn health_check() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "healthy".to_string(),
        timestamp: Utc::now(),
        service: "bank-udin-backend".to_string(),
    })
}
