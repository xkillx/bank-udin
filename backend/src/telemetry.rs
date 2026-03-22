use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

/// Initialize telemetry (logging and tracing)
pub fn init_telemetry() {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| {
                    "bank_udin_backend=debug,tower_http=debug,axum=debug".into()
                }),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();
}
