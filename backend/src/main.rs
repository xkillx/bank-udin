mod api;
mod config;
mod db;
mod error;
mod indexer;
mod telemetry;

use axum::{
    http::Method,
    routing::get,
    Router,
};
use db::repository::Repository;
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};
use tracing::info;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // Initialize telemetry
    telemetry::init_telemetry();

    info!("Starting Bank Udin Backend Service...");

    // Load configuration
    let config = config::Config::from_env()?;
    info!("Configuration loaded successfully");
    info!("Database URL: {}", config.database.url);
    info!("Polygon RPC: {}", config.polygon.rpc_url);
    info!("Server will bind to: {}", config.bind_address());

    // Create database pool
    info!("Connecting to database...");
    let db_pool = db::create_pool(&config.database.url).await?;
    info!("Database connected successfully");

    // Run migrations
    info!("Running database migrations...");
    sqlx::migrate!("./migrations").run(&db_pool).await?;
    info!("Migrations completed successfully");

    // Create repository
    let repository = Repository::new(db_pool.clone());

    // Build router
    let app = Router::new()
        // Health check
        .route("/health", get(api::health_check))

        // API v1 routes
        .route(
            "/api/v1/transactions/{address}",
            get(api::get_user_transactions),
        )
        .route(
            "/api/v1/users/{address}/summary",
            get(api::get_user_summary),
        )
        .route("/api/v1/pool/stats", get(api::get_pool_stats))
        .route(
            "/api/v1/activity/recent",
            get(api::get_recent_activity),
        )

        // Add CORS support
        .layer(
            CorsLayer::new()
                .allow_origin(Any)
                .allow_methods([Method::GET, Method::POST, Method::OPTIONS])
                .allow_headers(Any),
        )
        .with_state(repository);

    // Create indexer (optional, will be fully implemented in TD-19)
    // TODO: Uncomment in TD-19
    /*
    let processor = indexer::processor::EventProcessor::new(db_pool.clone());
    let mut event_indexer = indexer::EventIndexer::new(
        &config.polygon.rpc_url,
        config.polygon.clone(),
        processor,
        config.indexer.start_block,
        config.indexer.poll_interval_ms,
    ).await?;

    // Spawn indexer task
    tokio::spawn(async move {
        if let Err(e) = event_indexer.run().await {
            error!("Indexer error: {}", e);
        }
    });
    */

    // Bind to address
    let bind_address = config.bind_address();
    let socket_addr: SocketAddr = bind_address
        .parse()
        .unwrap_or_else(|_| "127.0.0.1:3000".parse().unwrap());

    info!("Server starting on http://{}", socket_addr);
    info!("Available endpoints:");
    info!("  GET  /health");
    info!("  GET  /api/v1/transactions/:address");
    info!("  GET  /api/v1/users/:address/summary");
    info!("  GET  /api/v1/pool/stats");
    info!("  GET  /api/v1/activity/recent");

    let listener = tokio::net::TcpListener::bind(socket_addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
