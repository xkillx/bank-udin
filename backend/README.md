# Bank Udin Backend

> Rust-based backend service for indexing blockchain events and providing REST API

## Tech Stack

- **Language**: Rust 1.85+
- **Framework**: Axum 0.8
- **Database**: PostgreSQL 16+
- **Blockchain**: Polygon (Amoy testnet)
- **Async Runtime**: Tokio
- **ORM**: SQLx (compile-time checked queries)

## Features

- ✅ REST API for transaction history
- ✅ User statistics and summaries
- ✅ Pool statistics (Mudarabah investment pool)
- ✅ Recent activity feed
- 🔲 Blockchain event indexing (TD-19)
- 🔲 Real-time WebSocket events (future)

## Quick Start

### Prerequisites

1. **PostgreSQL 16+**
   ```bash
   # Using Docker
   docker run -d \
     --name bankudin-db \
     -e POSTGRES_USER=bankudin \
     -e POSTGRES_PASSWORD=password \
     -e POSTGRES_DB=bankudin \
     -p 5432:5432 \
     postgres:16-alpine
   ```

2. **Rust 1.85+**
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

3. **Contract Addresses** (from foundry deployment)
   - UDIN Token
   - Bank Contract
   - Investment Pool Contract

### Setup

1. **Clone and navigate to backend**
   ```bash
   cd backend
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env
   ```

3. **Edit `.env` with your configuration**
   ```env
   DATABASE_URL=postgresql://bankudin:password@localhost:5432/bankudin
   POLYGON_RPC_URL=https://rpc-amoy.polygon.technology
   POLYGON_CHAIN_ID=80002

   # Add your deployed contract addresses
   UDIN_TOKEN_ADDRESS=0x...
   BANK_CONTRACT_ADDRESS=0x...
   INVESTMENT_POOL_ADDRESS=0x...
   ```

4. **Install sqlx-cli for migrations**
   ```bash
   cargo install sqlx-cli --no-default-features --features rustls,postgres
   ```

5. **Run database migrations**
   ```bash
   sqlx database create
   sqlx migrate run
   ```

6. **Build and run**
   ```bash
   cargo build
   cargo run
   ```

The server will start on `http://127.0.0.1:3000`

## API Endpoints

### Health Check
```
GET /health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2026-03-22T10:30:00Z",
  "service": "bank-udin-backend"
}
```

### Transaction History
```
GET /api/v1/transactions/:address?limit=50&offset=0
```

Response:
```json
{
  "data": {
    "transactions": [...],
    "pagination": {
      "total": 150,
      "limit": 50,
      "offset": 0,
      "has_more": true
    }
  },
  "status": "success"
}
```

### User Summary
```
GET /api/v1/users/:address/summary
```

Response:
```json
{
  "data": {
    "summary": {
      "address": "0x...",
      "first_seen": "2026-03-20T08:00:00Z",
      "total_transactions": 25,
      "total_deposited": "500000000000000000000",
      "total_withdrawn": "100000000000000000000",
      "total_staked": "200000000000000000000",
      "total_profits_claimed": "15000000000000000000",
      "last_activity": "2026-03-22T12:00:00Z"
    }
  },
  "status": "success"
}
```

### Pool Statistics
```
GET /api/v1/pool/stats
```

Response:
```json
{
  "data": {
    "stats": {
      "total_staked": "10000000000000000000000",
      "total_unstaked": "2000000000000000000000",
      "total_profit_distributed": "500000000000000000000",
      "unique_stakers": 45,
      "current_pool_size": "8000000000000000000000"
    }
  },
  "status": "success"
}
```

### Recent Activity
```
GET /api/v1/activity/recent?limit=20
```

## Architecture

```
backend/
├── migrations/         # SQL migrations
│   ├── 001_initial_schema.sql
│   └── 002_add_views.sql
├── src/
│   ├── main.rs        # Application entry point
│   ├── config.rs      # Configuration management
│   ├── error.rs       # Error types
│   ├── telemetry.rs   # Logging/tracing
│   ├── db/            # Database layer
│   │   ├── pool.rs    # Connection pool
│   │   ├── models.rs  # Data models
│   │   └── repository.rs # CRUD operations
│   ├── indexer/       # Blockchain event indexing
│   │   ├── events.rs  # Event definitions
│   │   ├── sync.rs    # Block sync service
│   │   └── processor.rs # Event processor
│   └── api/           # REST API
│       ├── handlers/  # Request handlers
│       └── responses.rs # Response types
└── Cargo.toml         # Dependencies
```

## Development

### Run with hot reload
```bash
cargo install cargo-watch
cargo watch -x run
```

### Run tests
```bash
cargo test
```

### Check code
```bash
cargo check
cargo clippy
```

### Format code
```bash
cargo fmt
```

## Database Schema

### Core Tables

- **users**: Wallet addresses tracked
- **transactions**: All blockchain events
- **bank_operations**: Deposit/withdraw records
- **stakes/unstakes**: Investment pool operations
- **profit_distributions**: Profit distribution events
- **profit_claims**: User profit claims
- **faucet_claims**: Faucet mint events

### Views

- **user_summary**: Aggregated user statistics
- **pool_stats**: Investment pool statistics
- **recent_transactions**: Latest transactions

See `migrations/` for full schema.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| DATABASE_URL | PostgreSQL connection string | Required |
| POLYGON_RPC_URL | Polygon RPC endpoint | Required |
| POLYGON_CHAIN_ID | Chain ID (Amoy=80002) | Required |
| UDIN_TOKEN_ADDRESS | UDIN token contract | Optional |
| BANK_CONTRACT_ADDRESS | Bank contract address | Optional |
| INVESTMENT_POOL_ADDRESS | Investment pool address | Optional |
| HOST | Server bind address | 127.0.0.1 |
| PORT | Server port | 3000 |
| INDEXER_START_BLOCK | Start block for indexing | 0 |
| INDEXER_POLL_INTERVAL_MS | Poll interval (ms) | 5000 |
| RUST_LOG | Log level filter | debug |

## Deployment

### Build for Production
```bash
cargo build --release
```

### Docker
```dockerfile
FROM rust:1.85 as builder
WORKDIR /app
COPY . .
RUN cargo build --release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates
COPY --from=builder /app/target/release/bank-udin-backend /usr/local/bin/
EXPOSE 3000
CMD ["bank-udin-backend"]
```

### Running with Docker Compose
```yaml
version: '3.8'
services:
  backend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://bankudin:password@db:5432/bankudin
    depends_on:
      - db

  db:
    image: postgres:16-alpine
    environment:
      - POSTGRES_USER=bankudin
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=bankudin
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

## Current Status

**TD-17 Status**: ✅ Complete

- ✅ Rust project initialized with Axum
- ✅ Database layer with SQLx
- ✅ REST API endpoints
- ✅ Configuration management
- ✅ Error handling
- ✅ Logging/tracing
- ✅ Database migrations
- 🔲 Event indexing (TD-19)
- 🔲 Full event parsing (TD-19)

## Next Steps

- **TD-18**: Design PostgreSQL schema (started, migrations complete)
- **TD-19**: Implement blockchain event indexer
- **TD-20**: Complete REST API with additional endpoints

## Resources

- [Axum Documentation](https://docs.rs/axum/)
- [SQLx Documentation](https://docs.rs/sqlx/)
- [Tokio Documentation](https://tokio.rs/)
- [Ethers-rs Documentation](https://docs.rs/ethers/)
