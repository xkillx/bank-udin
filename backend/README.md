# Bank Udin Backend

Rust-based backend service for indexing blockchain events and providing REST API

[![Rust](https://img.shields.io/badge/Rust-1.85-orange.svg)](https://www.rust-lang.org/)
[![Axum](https://img.shields.io/badge/Axum-0.8-red.svg)](https://docs.rs/axum/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org/)
[![SQLx](https://img.shields.io/badge/SQLx-0.8-green.svg)](https://docs.rs/sqlx/)

## Overview

The Bank Udin backend is a high-performance REST API service built with Rust and Axum. It indexes blockchain events from the Polygon network and provides historical data, analytics, and user statistics to the frontend application.

## Tech Stack

- **Language**: Rust 1.85+
- **Framework**: Axum 0.8 (async web framework)
- **Database**: PostgreSQL 16+
- **Blockchain**: Polygon (Amoy testnet)
- **Async Runtime**: Tokio
- **ORM**: SQLx (compile-time checked queries)
- **Serialization**: Serde

## Features

- REST API for transaction history
- User statistics and summaries
- Pool statistics (Mudarabah investment pool)
- Recent activity feed
- Blockchain event indexing
- Comprehensive error handling
- Structured logging and tracing
- Database migrations

## Quick Start

### Prerequisites

1. **PostgreSQL 16+**

   Using Docker:
   ```bash
   docker run -d \
     --name bankudin-db \
     -e POSTGRES_USER=bankudin \
     -e POSTGRES_PASSWORD=password \
     -e POSTGRES_DB=bankudin \
     -p 5432:5432 \
     postgres:16-alpine
   ```

   Using native installation:
   ```bash
   # macOS
   brew install postgresql@16
   brew services start postgresql@16

   # Ubuntu/Debian
   sudo apt-get install postgresql-16
   ```

2. **Rust 1.85+**

   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

3. **Contract Addresses**

   You will need the deployed contract addresses from the Foundry deployment:
   - UDIN Token address
   - Bank Contract address
   - Investment Pool Contract address

### Setup

1. **Navigate to backend directory**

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

   # Contract addresses from deployment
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

The server will start on http://127.0.0.1:3000

## Project Structure

```
backend/
├── migrations/              # SQL migrations
│   ├── 001_initial_schema.sql
│   ├── 002_add_views.sql
│   └── ...
├── src/
│   ├── main.rs             # Application entry point
│   ├── config.rs           # Configuration management
│   ├── error.rs            # Error types and handling
│   ├── telemetry.rs        # Logging and tracing
│   ├── db/                 # Database layer
│   │   ├── pool.rs         # Connection pool
│   │   ├── models.rs       # Data models
│   │   └── repository.rs   # CRUD operations
│   ├── indexer/            # Blockchain event indexing
│   │   ├── events.rs       # Event definitions
│   │   ├── sync.rs         # Block sync service
│   │   └── processor.rs    # Event processor
│   ├── blockchain/         # Blockchain client
│   │   ├── client.rs       # Web3 client
│   │   └── types.rs        # Blockchain types
│   └── api/                # REST API
│       ├── handlers/       # Request handlers
│       │   ├── health.rs
│       │   ├── transactions.rs
│       │   ├── users.rs
│       │   ├── pool.rs
│       │   └── activity.rs
│       ├── responses.rs    # Response types
│       └── routes.rs       # Route definitions
├── Cargo.toml              # Dependencies
└── .env.example            # Example environment file
```

## API Documentation

### Health Check

Check service health status.

```http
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

Get transaction history for a specific address.

```http
GET /api/v1/transactions/:address?limit=50&offset=0
```

Parameters:
- `address` (path): Wallet address
- `limit` (query): Results per page (default: 50)
- `offset` (query): Results offset (default: 0)

Response:
```json
{
  "data": {
    "transactions": [
      {
        "transaction_hash": "0x...",
        "from_address": "0x...",
        "to_address": "0x...",
        "event_type": "Deposited",
        "amount": "1000000000000000000000",
        "timestamp": "2026-03-22T10:00:00Z",
        "block_number": 12345
      }
    ],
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

Get aggregated statistics for a specific user.

```http
GET /api/v1/users/:address/summary
```

Parameters:
- `address` (path): Wallet address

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
      "total_unstaked": "50000000000000000000",
      "total_profits_claimed": "15000000000000000000",
      "last_activity": "2026-03-22T12:00:00Z"
    }
  },
  "status": "success"
}
```

### Pool Statistics

Get investment pool statistics.

```http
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
      "total_profits_claimed": "300000000000000000000",
      "unique_stakers": 45,
      "current_pool_size": "8000000000000000000000",
      "total_shares": "10000000000000000000000",
      "pending_profits": "200000000000000000000"
    }
  },
  "status": "success"
}
```

### Recent Activity

Get recent platform activity.

```http
GET /api/v1/activity/recent?limit=20
```

Parameters:
- `limit` (query): Number of recent activities (default: 20)

Response:
```json
{
  "data": {
    "activities": [
      {
        "transaction_hash": "0x...",
        "event_type": "Staked",
        "user_address": "0x...",
        "amount": "1000000000000000000000",
        "timestamp": "2026-03-22T12:00:00Z",
        "block_number": 12345
      }
    ]
  },
  "status": "success"
}
```

## Database Schema

### Core Tables

#### users
Wallet addresses tracked by the system.

```sql
- address (primary key)
- first_seen
- last_activity
- total_transactions
```

#### transactions
All blockchain events indexed from the smart contracts.

```sql
- id (primary key)
- transaction_hash
- block_number
- from_address
- to_address
- event_type
- amount
- timestamp
- created_at
```

#### bank_operations
Bank deposit and withdraw operations.

```sql
- id (primary key)
- user_address
- operation_type (deposit/withdraw)
- amount
- transaction_hash
- block_number
- timestamp
```

#### stakes
Investment pool stake operations.

```sql
- id (primary key)
- user_address
- amount
- transaction_hash
- block_number
- timestamp
```

#### unstakes
Investment pool unstake operations.

```sql
- id (primary key)
- user_address
- amount
- to_bank (boolean)
- transaction_hash
- block_number
- timestamp
```

#### profit_distributions
Owner profit distribution events.

```sql
- id (primary key)
- distributor_address
- amount
- transaction_hash
- block_number
- timestamp
```

#### profit_claims
User profit claim events.

```sql
- id (primary key)
- user_address
- amount
- transaction_hash
- block_number
- timestamp
```

#### faucet_claims
Faucet mint events.

```sql
- id (primary key)
- user_address
- amount
- transaction_hash
- block_number
- timestamp
```

### Views

#### user_summary
Aggregated user statistics combining all activity.

#### pool_stats
Investment pool statistics aggregated from stakes and profit distributions.

#### recent_transactions
Latest transactions across all types.

See `migrations/` directory for full schema definitions.

## Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| DATABASE_URL | PostgreSQL connection string | None | Yes |
| POLYGON_RPC_URL | Polygon RPC endpoint | None | Yes |
| POLYGON_CHAIN_ID | Chain ID (Amoy=80002) | None | Yes |
| UDIN_TOKEN_ADDRESS | UDIN token contract address | None | Yes |
| BANK_CONTRACT_ADDRESS | Bank contract address | None | Yes |
| INVESTMENT_POOL_ADDRESS | Investment pool address | None | Yes |
| HOST | Server bind address | 127.0.0.1 | No |
| PORT | Server port | 3000 | No |
| INDEXER_START_BLOCK | Start block for indexing | 0 | No |
| INDEXER_POLL_INTERVAL_MS | Poll interval in milliseconds | 5000 | No |
| RUST_LOG | Log level filter | debug | No |

## Development

### Hot Reload Development

```bash
# Install cargo-watch for auto-reload
cargo install cargo-watch

# Run with hot reload
cargo watch -x run
```

### Running Tests

```bash
# Run all tests
cargo test

# Run tests with output
cargo test -- --nocapture

# Run specific test
cargo test test_health_check

# Run tests with backtrace
cargo test -- --backtrace
```

### Code Quality

```bash
# Check code without building
cargo check

# Run linter
cargo clippy

# Format code
cargo fmt

# Check for unused dependencies
cargo +nightly udeps
```

### Database Management

```bash
# Create database
sqlx database create

# Run migrations
sqlx migrate run

# Revert last migration
sqlx migrate revert

# Add new migration
sqlx migrate add migration_name

# Drop database
sqlx database drop
```

## Deployment

### Production Build

```bash
# Build optimized binary
cargo build --release

# The binary will be at target/release/bank-udin-backend
```

### Docker Deployment

Create a `Dockerfile`:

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

Build and run:

```bash
docker build -t bank-udin-backend .
docker run -p 3000:3000 --env-file .env bank-udin-backend
```

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'
services:
  backend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://bankudin:password@db:5432/bankudin
      - POLYGON_RPC_URL=https://rpc-amoy.polygon.technology
      - POLYGON_CHAIN_ID=80002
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
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

Run with Docker Compose:

```bash
docker-compose up -d
```

### Systemd Service

Create `/etc/systemd/system/bank-udin-backend.service`:

```ini
[Unit]
Description=Bank Udin Backend Service
After=network.target

[Service]
Type=simple
User=bankudin
WorkingDirectory=/opt/bank-udin-backend
ExecStart=/opt/bank-udin-backend/target/release/bank-udin-backend
Restart=always
EnvironmentFile=/opt/bank-udin-backend/.env

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable bank-udin-backend
sudo systemctl start bank-udin-backend
```

## Architecture

### Application Flow

1. **Blockchain Event Listener**
   - Polls Polygon blockchain for new blocks
   - Filters relevant contract events
   - Decodes event data using ABI

2. **Event Processor**
   - Processes raw events
   - Transforms and validates data
   - Stores in database

3. **REST API**
   - Serves HTTP requests
   - Queries database for historical data
   - Returns formatted responses

### Error Handling

The application uses structured error handling:

- Custom error types for different failure modes
- Detailed error logging
- User-friendly error responses
- Graceful degradation

### Logging

Structured logging with tracing:

```rust
// Example usage
tracing::info!("Processing block: block_number={}", block_number);
tracing::error!("Failed to process transaction: error=?", error);
```

Log levels:
- ERROR: Critical errors
- WARN: Warning conditions
- INFO: Informational messages
- DEBUG: Detailed debugging info
- TRACE: Very detailed tracing

## Troubleshooting

### Common Issues

**Database Connection Failed**
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists

**Migration Errors**
- Run migrations sequentially
- Check migration file syntax
- Verify database permissions

**Indexer Not Starting**
- Check contract addresses in .env
- Verify RPC URL is accessible
- Check blockchain network status

**High Memory Usage**
- Reduce INDEXER_POLL_INTERVAL_MS
- Optimize database queries
- Check for memory leaks

## Performance Optimization

### Database Indexing

Key indexes are created on:
- transaction_hash
- user_address
- block_number
- timestamp
- event_type

### Query Optimization

- Use views for complex queries
- Implement query result caching
- Add pagination to large result sets
- Use connection pooling

### Resource Management

- Configure connection pool size
- Implement rate limiting on API
- Use async/await for I/O operations
- Monitor memory usage

## Current Status

### Completed Features

- Rust project initialized with Axum
- Database layer with SQLx
- REST API endpoints
- Configuration management
- Error handling
- Logging/tracing
- Database migrations
- Event indexing system

### Planned Features

- WebSocket support for real-time updates
- Additional analytics endpoints
- Caching layer with Redis
- Enhanced monitoring and metrics
- GraphQL API alternative

## Additional Resources

- [Axum Documentation](https://docs.rs/axum/)
- [SQLx Documentation](https://docs.rs/sqlx/)
- [Tokio Documentation](https://tokio.rs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Rust Documentation](https://www.rust-lang.org/)

## Contributing

When contributing to the backend:

1. Follow Rust style guidelines
2. Write tests for new features
3. Update documentation
4. Use meaningful commit messages
5. Ensure all tests pass

## License

This project is licensed under the MIT License.
