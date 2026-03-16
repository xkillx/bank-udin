# Bank Udin 🏦

> Educational Web3 Sharia Banking Simulation Platform

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue.svg)](https://soliditylang.org/)
[![Foundry](https://img.shields.io/badge/Foundry-1.5.1-orange.svg)](https://getfoundry.sh/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

## Overview

Bank Udin is a **learning project** that demonstrates how Islamic banking principles can be implemented using blockchain technology. The system simulates a Sharia-compliant digital banking environment using a mock token called **UDIN** (1 UDIN = 1 USD simulation).

## 🎯 Learning Goals

This project helps developers learn:
- Smart contract development with Foundry
- Angular frontend with Web3 integration
- Rust backend with PostgreSQL
- Decentralized finance (DeFi) concepts
- Islamic finance principles (Mudarabah, profit-sharing)
- Polygon blockchain deployment

## 📁 Project Structure

```
bank-udin/
├── contracts/       # Solidity smart contracts (Foundry)
│   ├── src/         # Contract sources
│   ├── script/      # Deployment scripts
│   ├── test/        # Contract tests
│   └── lib/         # Dependencies (gitignored, use forge install)
├── frontend/        # Angular Web3 app (coming soon)
└── backend/         # Rust API service (coming soon)
```

## 🚀 Quick Start

### Prerequisites

- [Foundry](https://getfoundry.sh/) (forge, cast, anvil)
- Node.js 18+ (for frontend)
- Rust (for backend)
- PostgreSQL (for backend)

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

# Deploy to Polygon Amoy
forge script script/DeployUDIN.s.sol \
  --rpc-url $POLYGON_AMOY_RPC_URL \
  --broadcast \
  --verify
```

### Frontend (Coming Soon)

```bash
cd frontend
npm install
ng serve
```

### Backend (Coming Soon)

```bash
cd backend
cargo build
cargo run
```

## 🔑 Environment Variables

Create a `.env` file in the project root:

```env
# Polygon Amoy Testnet RPC URL
POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY

# Private Key for deployment (use a dedicated wallet)
PRIVATE_KEY=your_private_key_here

# PolygonScan API Key for contract verification
POLYGONSCAN_API_KEY=your_polygonscan_key
```

## 📜 Smart Contracts

### UDINToken
- **Standard**: ERC-20
- **Symbol**: UDIN
- **Features**: Faucet system (100 UDIN/24hr)
- **Security**: OpenZeppelin contracts

### Coming Soon
- **BankContract**: Deposit/withdraw system
- **InvestmentPool**: Mudarabah profit-sharing model

## 🧪 Testing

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

## 📊 Current Progress

- ✅ Foundry development environment setup
- ✅ UDINToken contract with faucet
- 📝 Bank contract (planned)
- 📝 Investment pool contract (planned)

## 🏗️ Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│  Frontend   │─────▶│  Smart       │─────▶│   Polygon   │
│  (Angular)  │      │  Contracts   │      │  Amoy Testnet│
└─────────────┘      └──────────────┘      └─────────────┘
       │                    │
       │                    ▼
       │            ┌──────────────┐
       └───────────▶│  Backend     │
                    │  (Rust/PG)   │
                    └──────────────┘
```

## 🛡️ Security

- OpenZeppelin audited contracts
- Reentrancy protection
- Access control (Ownable)
- Integer overflow protection
- Faucet abuse prevention

## 🔗 Resources

- [Foundry Book](https://book.getfoundry.sh/)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Polygon Documentation](https://docs.polygon.technology/)
- [Solidity by Example](https://solidity-by-example.org/)
- [Islamic Finance Principles](https://www.investopedia.com/terms/i/islamic-financing.asp)

## 🤝 Contributing

This is an educational project. Feel free to:
- Report issues
- Suggest improvements
- Submit pull requests
- Share feedback

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚖️ Sharia Compliance Note

**Disclaimer**: This project is for **educational purposes only**. It simulates Islamic finance concepts and does not constitute financial advice or real Sharia compliance certification.

---

**Built with ❤️ for learning Web3 and Islamic finance**

*GitHub*: [xkillx/bank-udin](https://github.com/xkillx/bank-udin)
