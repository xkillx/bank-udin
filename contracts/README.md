# Bank Udin Smart Contracts

Foundry-based Solidity smart contracts for the Bank Udin platform

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue.svg)](https://soliditylang.org/)
[![Foundry](https://img.shields.io/badge/Foundry-1.5.1-orange.svg)](https://getfoundry.sh/)
[![OpenZeppelin](https://img.shields.io/badge/OpenZeppelin-5.0-green.svg)](https://docs.openzeppelin.com/contracts/)

## Overview

This directory contains the Solidity smart contracts that power the Bank Udin platform. The contracts implement a Sharia-compliant banking simulation using the UDIN token, including deposit/withdraw operations and a Mudarabah-based investment pool.

## Smart Contracts

### UDINToken

An ERC-20 token with built-in faucet functionality for testing.

**Features:**
- ERC-20 standard implementation
- Faucet system: 100 UDIN per 24 hours
- Pausable for emergency stops
- Mintable by owner

**Key Functions:**
- `claimFaucet()` - Claim 100 UDIN tokens (once per 24 hours)
- `mint(address, uint256)` - Mint tokens (owner only)
- `pause()` / `unpause()` - Emergency pause controls

### BankContract

A deposit and withdraw system for UDIN tokens.

**Features:**
- Deposit UDIN tokens to earn returns
- Withdraw tokens on demand
- Track user balances and total deposits
- Support for direct deposits from contracts (e.g., InvestmentPool)
- Reentrancy protection
- Pausable for emergencies

**Key Functions:**
- `deposit(uint256 amount)` - Deposit UDIN to bank
- `depositFor(address user, uint256 amount)` - Deposit on behalf of user
- `withdraw(uint256 amount)` - Withdraw UDIN from bank
- `getBalance(address user)` - Get user's bank balance
- `getTotalDeposits()` - Get total deposits across all users
- `getUserCount()` - Get number of users

### InvestmentPool

A Mudarabah-based investment pool with profit distribution.

**Features:**
- Stake UDIN to participate in investments
- Automatic profit distribution by owner
- Profit claims based on stake share
- Direct unstake to bank account
- Reentrancy protection
- Pausable for emergencies

**Key Functions:**
- `stake(uint256 amount)` - Stake UDIN in pool
- `unstake(uint256 amount, bool toBank)` - Unstake from pool
- `claimProfits()` - Claim pending profits
- `distributeProfits(uint256 amount)` - Distribute profits to stakers (owner)
- `getStakedBalance(address user)` - Get user's staked amount
- `getPendingProfits(address user)` - Get user's pending profits
- `getTotalStaked()` - Get total UDIN staked in pool
- `getCurrentPoolSize()` - Get current pool size (staked minus unstaked)

## Project Structure

```
contracts/
├── src/                        # Contract source files
│   ├── tokens/                 # Token contracts
│   │   └── UDINToken.sol       # UDIN ERC-20 token
│   ├── bank/                   # Banking contracts
│   │   └── BankContract.sol    # Bank deposit/withdraw
│   ├── investment/             # Investment contracts
│   │   └── InvestmentPool.sol  # Mudarabah pool
│   └── interfaces/             # Contract interfaces
│       ├── IUDINToken.sol      # Token interface
│       ├── IBankContract.sol   # Bank interface
│       └── IInvestmentPool.sol # Pool interface
├── script/                     # Deployment scripts
│   └── DeployAll.s.sol         # Deploy all contracts
├── test/                       # Contract tests
│   ├── UDINToken.t.sol         # Token tests
│   ├── BankContract.t.sol      # Bank tests
│   └── InvestmentPool.t.sol    # Pool tests
├── lib/                        # Dependencies
│   ├── forge-std/              # Foundry standard library
│   └── openzeppelin-contracts/ # OpenZeppelin contracts
├── foundry.toml                # Foundry configuration
└── REMAPPINGS.txt              # Import path remappings
```

## Quick Start

### Prerequisites

- Foundry installed (forge, cast, anvil)
- Polygon Amoy testnet RPC URL
- Wallet with MATIC for gas fees
- PolygonScan API key (for contract verification)

### Installation

```bash
# Navigate to contracts directory
cd contracts

# Install dependencies
forge install

# Install OpenZeppelin contracts
forge install OpenZeppelin/openzeppelin-contracts
```

### Building

```bash
# Build all contracts
forge build

# Build with detailed output
forge build --verbose
```

### Testing

```bash
# Run all tests
forge test

# Run specific test contract
forge test --match-contract UDINTokenTest

# Run specific test function
forge test --match-test testClaimFaucet

# Run with gas report
forge test --gas-report

# Run with coverage
forge coverage

# Run tests with detailed output
forge test -vvv
```

## Deployment

### Environment Setup

Create a `.env` file in the project root:

```env
# Polygon Amoy Testnet RPC URL
POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY

# Private Key for deployment (use a dedicated testnet wallet only)
PRIVATE_KEY=your_private_key_here

# PolygonScan API Key for contract verification
POLYGONSCAN_API_KEY=your_polygonscan_key
```

### Deploy to Polygon Amoy

```bash
# Deploy all contracts
forge script script/DeployAll.s.sol \
  --rpc-url $POLYGON_AMOY_RPC_URL \
  --broadcast \
  --verify \
  --etherscan-api-key $POLYGONSCAN_API_KEY
```

The deployment script will:
1. Deploy UDIN token contract
2. Deploy Bank contract with UDIN address
3. Deploy InvestmentPool with UDIN and Bank addresses
4. Verify all contracts on PolygonScan

### Deploy to Other Networks

```bash
# Polygon Mainnet
forge script script/DeployAll.s.sol \
  --rpc-url $POLYGON_MAINNET_RPC_URL \
  --broadcast \
  --verify

# Local Anvil node
forge script script/DeployAll.s.sol \
  --rpc-url anvil \
  --broadcast \
  --unwrap
```

## Contract Interaction

### Using Cast

```bash
# Set your wallet address
WALLET_ADDRESS=0xYourAddress

# Claim UDIN from faucet
cast send <UDIN_TOKEN_ADDRESS> \
  "claimFaucet()" \
  --rpc-url $POLYGON_AMOY_RPC_URL \
  --private-key $PRIVATE_KEY

# Check UDIN balance
cast call <UDIN_TOKEN_ADDRESS> \
  "balanceOf(address)(uint256)" \
  $WALLET_ADDRESS \
  --rpc-url $POLYGON_AMOY_RPC_URL

# Deposit to bank
cast send <BANK_ADDRESS> \
  "deposit(uint256)" \
  1000000000000000000000 \
  --rpc-url $POLYGON_AMOY_RPC_URL \
  --private-key $PRIVATE_KEY

# Get bank balance
cast call <BANK_ADDRESS> \
  "getBalance(address)(uint256)" \
  $WALLET_ADDRESS \
  --rpc-url $POLYGON_AMOY_RPC_URL
```

## Testing Guide

### Test Coverage

The project includes comprehensive tests for all contracts:

```bash
# UDINToken tests
- testClaimFaucet()
- testClaimFaucetCooldown()
- testClaimFaucetZeroAddress()
- testMint()
- testMintNotOwner()
- testPause()
- testUnpause()

# BankContract tests
- testDeposit()
- testDepositZeroAmount()
- testDepositNotApproved()
- testDepositFor()
- testWithdraw()
- testWithdrawInsufficientBalance()
- testGetBalance()
- testGetTotalDeposits()
- testPause()
- testUnpause()

# InvestmentPool tests
- testStake()
- testStakeZeroAmount()
- testStakeNotApproved()
- testUnstake()
- testUnstakeToBank()
- testUnstakeInsufficientBalance()
- testClaimProfits()
- testDistributeProfits()
- testDistributeProfitsNotOwner()
- testGetPendingProfits()
- testGetTotalStaked()
```

### Running Tests

```bash
# Run all tests with summary
forge test --summary

# Run tests with gas snapshot
forge test --gas-snapshot

# Generate coverage report
forge coverage --report lcov
```

## Security Features

All contracts implement industry-standard security practices:

### Reentrancy Protection

- Uses OpenZeppelin's ReentrancyGuard
- Protection on all state-changing external functions

### Access Control

- Uses OpenZeppelin's Ownable pattern
- Owner-only functions for sensitive operations

### Integer Safety

- Solidity 0.8.20 has built-in overflow/underflow checks
- SafeERC20 for all token transfers

### Emergency Controls

- Pausable functionality on all contracts
- Owner can pause in case of emergency

### Input Validation

- Zero address checks
- Zero amount checks
- Sufficient balance checks
- Allowance checks for token operations

## Gas Optimization

The contracts are optimized for gas efficiency:

- Use of `immutable` variables for constant values
- Efficient storage packing
- Minimal external calls
- Custom errors for gas savings

## Audit Considerations

Before mainnet deployment, consider:

1. Professional smart contract audit
2. Bug bounty program
3. Extensive testing on testnet
4. Security review of dependencies
5. Gradual rollout with limits

## Upgradeability

Current contracts are not upgradeable. For production use, consider:

- OpenZeppelin upgradeable contracts
- Proxy patterns for upgrades
- Timelock for critical operations

## Foundry Configuration

The `foundry.toml` file includes:

```toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.20"
optimizer = true
optimizer_runs = 200

[rpc_endpoints]
polygon_amoy = "${POLYGON_AMOY_RPC_URL}"
```

## Common Issues

### Import Errors

If you encounter import errors:

```bash
# Clean build artifacts
forge clean

# Reinstall dependencies
forge install

# Rebuild
forge build
```

### Verification Failures

If contract verification fails:

1. Check your PolygonScan API key
2. Ensure contract source code matches exactly
3. Verify compiler version matches
4. Check optimizer settings

### Test Failures

If tests fail:

1. Ensure you have the latest dependencies
2. Run `forge clean` before testing
3. Check for network issues
4. Verify Foundry version compatibility

## Development Workflow

### 1. Create New Contract

```bash
# Create new contract file
touch src/newcontract/NewContract.sol
```

### 2. Write Contract

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract NewContract is Ownable {
    // Your contract code
}
```

### 3. Create Tests

```bash
# Create test file
touch test/NewContract.t.sol
```

### 4. Write Tests

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/newcontract/NewContract.sol";

contract NewContractTest is Test {
    // Your test code
}
```

### 5. Test and Deploy

```bash
# Run tests
forge test

# Deploy contract
forge create \
  --rpc-url $POLYGON_AMOY_RPC_URL \
  --private-key $PRIVATE_KEY \
  src/newcontract/NewContract.sol:NewContract \
  --constructor-args arg1 arg2
```

## Additional Resources

- [Foundry Book](https://book.getfoundry.sh/)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Solidity Documentation](https://docs.soliditylang.org/)
- [Polygon Documentation](https://docs.polygon.technology/)
- [Solidity by Example](https://solidity-by-example.org/)

## License

This project is licensed under the MIT License.
