# Bank Udin

Educational Web3 Sharia Banking Simulation Platform

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue.svg)](https://soliditylang.org/)
[![Foundry](https://img.shields.io/badge/Foundry-1.5.1-orange.svg)](https://getfoundry.sh/)
[![Angular](https://img.shields.io/badge/Angular-19.2-red.svg)](https://angular.dev/)
[![Rust](https://img.shields.io/badge/Rust-1.85-orange.svg)](https://www.rust-lang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

## Overview

Bank Udin is an educational project that demonstrates how Islamic banking principles can be implemented using blockchain technology. The system simulates a Sharia-compliant digital banking environment using a mock token called UDIN (1 UDIN equals 1 USD in simulation).

This platform is designed for developers who want to learn about smart contract development, Web3 integration, and Islamic finance concepts through hands-on practice.

## What You Will Learn

This project helps developers learn:

- Smart contract development using Foundry
- Angular frontend with Web3 integration
- Rust backend service with PostgreSQL
- Decentralized finance (DeFi) concepts
- Islamic finance principles including Mudarabah and profit-sharing
- Polygon blockchain deployment
- Event indexing and REST API design

## Project Structure

```
bank-udin/
├── contracts/       # Solidity smart contracts
│   ├── src/         # Contract sources
│   ├── script/      # Deployment scripts
│   ├── test/        # Contract tests
│   └── lib/         # Dependencies
├── frontend/        # Angular Web3 application
│   ├── src/         # Application source
│   └── angular.json # Angular configuration
└── backend/         # Rust API service
    ├── src/         # Service source
    └── migrations/  # Database migrations
```

## Quick Start

### Prerequisites

Before you begin, ensure you have the following installed:

- [Foundry](https://getfoundry.sh/) (forge, cast, anvil) for smart contract development
- [Node.js 18+](https://nodejs.org/) for frontend development
- [Rust 1.85+](https://www.rust-lang.org/) for backend service
- [PostgreSQL 16+](https://www.postgresql.org/) for backend database

### Smart Contracts

```bash
# Navigate to contracts directory
cd contracts

# Install dependencies
forge install

# Build contracts
forge build

# Run tests
forge test

# Deploy to Polygon Amoy testnet
forge script script/DeployAll.s.sol \
  --rpc-url $POLYGON_AMOY_RPC_URL \
  --broadcast \
  --verify
```

### Frontend

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

The application will be available at http://localhost:4200/

### Backend

```bash
# Navigate to backend directory
cd backend

# Create environment file
cp .env.example .env

# Edit .env with your configuration

# Install sqlx-cli for database management
cargo install sqlx-cli --no-default-features --features rustls,postgres

# Create database and run migrations
sqlx database create
sqlx migrate run

# Build and run the service
cargo build
cargo run
```

The API server will start on http://127.0.0.1:3000

## Environment Variables

Create a `.env` file in the project root:

```env
# Polygon Amoy Testnet RPC URL
POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY

# Private Key for deployment (use a dedicated testnet wallet only)
PRIVATE_KEY=your_private_key_here

# PolygonScan API Key for contract verification
POLYGONSCAN_API_KEY=your_polygonscan_key
```

For backend configuration, see `backend/.env.example`

## Smart Contracts

### UDINToken

- **Standard**: ERC-20
- **Symbol**: UDIN
- **Features**: Faucet system (100 UDIN per 24 hours)
- **Security**: Built on OpenZeppelin contracts

### BankContract

- **Purpose**: Deposit and withdraw UDIN tokens
- **Features**: Pausable, reentrancy guarded, access control
- **Functionality**: Track user balances and total deposits

### InvestmentPool

- **Purpose**: Mudarabah-based investment system
- **Features**: Profit distribution, staking mechanism
- **Model**: Sharia-compliant profit-sharing

## Testing

### Smart Contract Tests

```bash
cd contracts

# Run all tests
forge test

# Run specific test
forge test --match-test test_FaucetClaim

# Run with gas report
forge test --gas-report

# Run with coverage
forge coverage
```

### Frontend Tests

```bash
cd frontend

# Run unit tests
npm test

# Run end-to-end tests
npm run e2e
```

### Backend Tests

```bash
cd backend

# Run tests
cargo test

# Run with coverage
cargo tarpaulin --out Html
```

## Architecture

The platform follows a three-tier architecture:

```
Frontend (Angular)
    |
    v
Smart Contracts (Solidity)
    |
    v
Polygon Amoy Testnet

Frontend (Angular)
    |
    v
Backend API (Rust)
    |
    v
PostgreSQL Database
```

### Component Communication

- The frontend interacts directly with smart contracts for transactions
- The backend indexes blockchain events and provides historical data
- The frontend queries the backend for analytics and transaction history

## Security Features

- OpenZeppelin audited contracts
- Reentrancy protection on all external calls
- Access control using Ownable pattern
- Integer overflow/underflow protection
- Pausable functionality for emergency stops
- Faucet abuse prevention with time limits

## API Documentation

### Backend Endpoints

- `GET /health` - Health check
- `GET /api/v1/transactions/:address` - Transaction history
- `GET /api/v1/users/:address/summary` - User statistics
- `GET /api/v1/pool/stats` - Pool statistics
- `GET /api/v1/activity/recent` - Recent activity feed

See `backend/README.md` for detailed API documentation.

## Development Workflow

### 1. Smart Contract Development

```bash
cd contracts
# Edit contracts in src/
forge build
forge test
```

### 2. Frontend Development

```bash
cd frontend
# Edit components in src/
npm start
# Changes will auto-reload
```

### 3. Backend Development

```bash
cd backend
# Edit source in src/
cargo watch -x run
# Changes will auto-reload
```

## Deployment

### Smart Contract Deployment

See individual README files:
- `contracts/README.md` for contract deployment guide

### Frontend Deployment

The frontend can be deployed to any static hosting service:

```bash
cd frontend
npm run build
# Deploy the dist/ directory
```

### Backend Deployment

The backend can be deployed as a Docker container:

```bash
cd backend
docker build -t bank-udin-backend .
docker run -p 3000:3000 bank-udin-backend
```

## Contributing

This is an educational project. Contributions are welcome through:

- Reporting issues
- Suggesting improvements
- Submitting pull requests
- Sharing feedback

Please ensure all tests pass before submitting a pull request.

## License

This project is licensed under the MIT License.

## Sharia Compliance Note

This project is for educational purposes only. It simulates Islamic finance concepts and does not constitute financial advice or represent certified Sharia compliance.

## Resources

### Documentation

- [Foundry Book](https://book.getfoundry.sh/)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Angular Documentation](https://angular.dev/)
- [Axum Documentation](https://docs.rs/axum/)
- [Polygon Documentation](https://docs.polygon.technology/)

### Learning Resources

- [Solidity by Example](https://solidity-by-example.org/)
- [Islamic Finance Principles](https://www.investopedia.com/terms/i/islamic-financing.asp)
- [Web3 Documentation](https://docs.web3js.org/)

## Project Status

### Completed Features

- Foundry development environment setup
- UDINToken contract with faucet functionality
- BankContract with deposit/withdraw operations
- InvestmentPool with Mudarabah profit-sharing
- Angular frontend with Web3 integration
- Rust backend with REST API
- PostgreSQL database with event indexing
- Comprehensive test coverage

### Roadmap

- Enhanced frontend UI/UX
- Additional investment pool features
- Real-time WebSocket updates
- Mobile application
- Additional blockchain networks support

## Support

For questions or issues:

1. Check existing documentation in each module's README
2. Review the code comments and tests
3. Open an issue on GitHub

---

GitHub: [xkillx/bank-udin](https://github.com/xkillx/bank-udin)
