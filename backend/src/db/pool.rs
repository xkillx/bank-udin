use anyhow::Result;
use sqlx::{PgPool, Pool, Postgres};

/// Type alias for database connection pool
pub type DbPool = Pool<Postgres>;

/// Create a new database connection pool
pub async fn create_pool(database_url: &str) -> Result<DbPool> {
    let pool = PgPool::connect(database_url).await?;

    // Verify connection
    sqlx::query("SELECT 1")
        .fetch_one(&pool)
        .await?;

    Ok(pool)
}
