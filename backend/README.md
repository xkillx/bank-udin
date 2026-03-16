# Bank Udin Backend

> Rust-based backend service for indexing and API services

## Tech Stack

- **Language**: Rust
- **Framework**: Axum or Actix Web
- **Database**: PostgreSQL
- **Functionality**:
  - Blockchain event indexing
  - REST API for dashboard data
  - Transaction history aggregation
  - User activity reporting

## Setup (Coming Soon)

```bash
cd backend
cargo build
cargo run
```

## Architecture

```
backend/
├── migrations/       # Database migrations
├── src/
│   ├── main.rs      # Application entry point
│   ├── indexer/     # Blockchain event listener
│   ├── api/         # REST endpoints
│   ├── db/          # Database models
│   └── services/    # Business logic
└── Cargo.toml       # Rust dependencies
```

## Features

- Listen to smart contract events
- Store indexed data in PostgreSQL
- Expose REST API for frontend
- Aggregate user activity
- Transaction history queries

## Development Status

📝 **Status**: Planning - See [KANBAN.md](../md-files/KANBAN.md) for backend tasks

## Resources

- [Axum Documentation](https://docs.rs/axum/)
- [Actix Web](https://actix.rs/)
- [PostgreSQL](https://www.postgresql.org/docs/)
