use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};

/// Application configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config {
    pub database: DatabaseConfig,
    pub polygon: PolygonConfig,
    pub server: ServerConfig,
    pub indexer: IndexerConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatabaseConfig {
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolygonConfig {
    pub rpc_url: String,
    pub chain_id: u64,
    pub udin_token_address: Option<String>,
    pub bank_contract_address: Option<String>,
    pub investment_pool_address: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServerConfig {
    pub host: String,
    pub port: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexerConfig {
    pub start_block: u64,
    pub poll_interval_ms: u64,
}

impl Config {
    /// Load configuration from environment variables
    pub fn from_env() -> Result<Self> {
        dotenv::dotenv().ok();

        let database_url = std::env::var("DATABASE_URL")
            .context("DATABASE_URL must be set")?;

        let rpc_url = std::env::var("POLYGON_RPC_URL")
            .context("POLYGON_RPC_URL must be set")?;

        let chain_id = std::env::var("POLYGON_CHAIN_ID")
            .context("POLYGON_CHAIN_ID must be set")?
            .parse::<u64>()
            .context("POLYGON_CHAIN_ID must be a valid u64")?;

        let udin_token_address = std::env::var("UDIN_TOKEN_ADDRESS").ok();
        let bank_contract_address = std::env::var("BANK_CONTRACT_ADDRESS").ok();
        let investment_pool_address = std::env::var("INVESTMENT_POOL_ADDRESS").ok();

        let host = std::env::var("HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
        let port = std::env::var("PORT")
            .unwrap_or_else(|_| "3000".to_string())
            .parse::<u16>()
            .context("PORT must be a valid u16")?;

        let start_block = std::env::var("INDEXER_START_BLOCK")
            .unwrap_or_else(|_| "0".to_string())
            .parse::<u64>()
            .context("INDEXER_START_BLOCK must be a valid u64")?;

        let poll_interval_ms = std::env::var("INDEXER_POLL_INTERVAL_MS")
            .unwrap_or_else(|_| "5000".to_string())
            .parse::<u64>()
            .context("INDEXER_POLL_INTERVAL_MS must be a valid u64")?;

        Ok(Config {
            database: DatabaseConfig { url: database_url },
            polygon: PolygonConfig {
                rpc_url,
                chain_id,
                udin_token_address,
                bank_contract_address,
                investment_pool_address,
            },
            server: ServerConfig { host, port },
            indexer: IndexerConfig {
                start_block,
                poll_interval_ms,
            },
        })
    }

    /// Get the server bind address
    pub fn bind_address(&self) -> String {
        format!("{}:{}", self.server.host, self.server.port)
    }
}
