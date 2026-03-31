# Bank Udin Frontend

Angular Web3 application for the Bank Udin platform

[![Angular](https://img.shields.io/badge/Angular-19.2-red.svg)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Ethers.js](https://img.shields.io/badge/Ethers-6.16-orange.svg)](https://docs.ethers.org/)

## Overview

The Bank Udin frontend is a modern Angular application that provides a user interface for interacting with the Bank Udin smart contracts on the Polygon blockchain. It enables users to manage their UDIN tokens, deposit to the bank, stake in investment pools, and track their activities.

## Features

- Wallet connection with MetaMask and Web3 providers
- UDIN token faucet integration
- Bank deposit and withdraw operations
- Investment pool staking and unstaking
- Real-time balance updates
- Transaction history display
- Responsive design with Tailwind CSS
- Beginner-friendly interface

## Tech Stack

- **Framework**: Angular 19.2
- **Language**: TypeScript 5.7
- **Blockchain Library**: Ethers.js 6.16
- **Styling**: Tailwind CSS 3.4
- **Build Tool**: Angular CLI

## Prerequisites

Before running this application, ensure you have:

- Node.js 18+ installed
- npm or yarn package manager
- A Web3 wallet (MetaMask recommended)
- Access to Polygon Amoy testnet (or deployed contracts)

## Quick Start

### Installation

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install
```

### Development Server

```bash
# Start the development server
npm start
```

The application will open at http://localhost:4200/

The server will automatically reload when you make changes to any source files.

### Production Build

```bash
# Build for production
npm run build

# The build artifacts will be stored in the dist/ directory
```

## Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── core/              # Core services and singletons
│   │   │   ├── services/
│   │   │   │   ├── bank/              # Bank contract service
│   │   │   │   ├── investment-pool/   # Investment pool service
│   │   │   │   ├── web3/              # Web3 connection service
│   │   │   │   ├── wallet/            # Wallet management service
│   │   │   │   └── notifications/     # Notification service
│   │   │   └── guards/                # Route guards
│   │   ├── shared/            # Shared components and modules
│   │   │   ├── components/
│   │   │   │   ├── deposit-modal/          # Deposit modal
│   │   │   │   ├── stake-modal/            # Stake modal
│   │   │   │   └── investment-pool-section/ # Pool display
│   │   │   ├── directives/      # Custom directives
│   │   │   └── pipes/           # Custom pipes
│   │   ├── pages/              # Page components
│   │   │   ├── home/           # Home page
│   │   │   ├── about/          # About page
│   │   │   └── learn/          # Learning resources
│   │   ├── shared.module.ts    # Shared module definition
│   │   └── app.routes.ts       # Route configuration
│   ├── assets/                 # Static assets
│   ├── environments/           # Environment configurations
│   ├── index.html              # HTML entry point
│   ├── main.ts                 # Application bootstrap
│   └── styles.scss             # Global styles
├── angular.json                # Angular configuration
├── tailwind.config.js          # Tailwind configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies
```

## Core Services

### Web3Service

Manages Web3 provider connections and blockchain interactions.

**Key Methods:**
- `connectWallet()` - Connect user's Web3 wallet
- `disconnectWallet()` - Disconnect wallet
- `getProvider()` - Get Ethers provider
- `getSigner()` - Get transaction signer

### WalletService

Handles wallet state and balance tracking.

**Key Methods:**
- `getBalance()` - Get UDIN token balance
- `refreshBalances()` - Refresh all balances
- `monitorAccountChanges()` - Watch for account changes

### BankService

Interacts with the BankContract smart contract.

**Key Methods:**
- `deposit(amount)` - Deposit UDIN to bank
- `withdraw(amount)` - Withdraw UDIN from bank
- `getBankBalance(address)` - Get bank balance for address
- `refreshBankData()` - Refresh bank data

### InvestmentPoolService

Manages investment pool interactions.

**Key Methods:**
- `stake(amount)` - Stake UDIN in pool
- `unstake(amount, toBank)` - Unstake from pool
- `claimProfits()` - Claim pending profits
- `refreshPoolData()` - Refresh pool statistics

### ContractsService

Provides low-level contract interaction methods.

**Key Methods:**
- `getUDINBalance()` - Get token balance
- `getBankBalance()` - Get bank balance
- `getStakedBalance()` - Get staked amount
- `withdraw()` - Execute withdraw transaction
- `stake()` - Execute stake transaction

## Configuration

### Environment Files

The application uses environment files for configuration:

**Development** (`src/environments/environment.ts`):
```typescript
export const environment = {
  production: false,
  polygonChainId: 80002,
  polygonRPCUrl: 'https://rpc-amoy.polygon.technology',
  contracts: {
    udinToken: '0x...',
    bankContract: '0x...',
    investmentPool: '0x...'
  }
};
```

**Production** (`src/environments/environment.prod.ts`):
```typescript
export const environment = {
  production: true,
  polygonChainId: 137,
  polygonRPCUrl: 'https://polygon-rpc.com',
  contracts: {
    udinToken: '0x...',
    bankContract: '0x...',
    investmentPool: '0x...'
  }
};
```

Update the contract addresses after deploying your smart contracts.

## Component Usage

### Deposit Modal

Provides a modal interface for depositing UDIN tokens to the bank.

```typescript
import { DepositModalComponent } from '@shared/components/deposit-modal/deposit-modal.component';

// Usage in template
<app-deposit-modal></app-deposit-modal>
```

### Stake Modal

Provides a modal interface for staking UDIN in the investment pool.

```typescript
import { StakeModalComponent } from '@shared/components/stake-modal/stake-modal.component';

// Usage in template
<app-stake-modal></app-stake-modal>
```

### Investment Pool Section

Displays investment pool statistics and user staking information.

```typescript
import { InvestmentPoolSectionComponent } from '@shared/components/investment-pool-section/investment-pool-section.component';

// Usage in template
<app-investment-pool-section></app-investment-pool-section>
```

## User Flow

### Connecting a Wallet

1. Click "Connect Wallet" button
2. Select your Web3 provider (MetaMask, WalletConnect, etc.)
3. Approve the connection request
4. Wallet address and balance will display

### Depositing to Bank

1. Ensure you have UDIN tokens (use faucet if needed)
2. Click "Deposit" button
3. Enter deposit amount
4. Confirm transaction in wallet
5. Wait for transaction confirmation
6. Bank balance will update automatically

### Staking in Pool

1. Deposit UDIN to bank first (required)
2. Click "Stake" button
3. Enter stake amount
4. Approve two transactions:
   - Withdraw from bank
   - Stake to pool
5. Wait for confirmations
6. Staked balance will update

### Unstaking from Pool

1. Click "Unstake" button
2. Enter unstake amount
3. Choose destination:
   - "To Wallet" - Receive UDIN in wallet
   - "To Bank" - Deposit back to bank account
4. Confirm transaction in wallet
5. Wait for confirmation
6. Balances will update

## Testing

### Unit Tests

```bash
# Run unit tests
npm test

# Run with coverage
npm test -- --code-coverage
```

### End-to-End Tests

```bash
# Run e2e tests
npm run e2e
```

## Building for Production

```bash
# Standard production build
npm run build

# Build with specific configuration
ng build --configuration production

# Build for different base URL
ng build --base-href /your-path/
```

The output will be in the `dist/` directory and can be deployed to any static hosting service.

## Deployment

### Static Hosting

The built application can be deployed to:

- Netlify
- Vercel
- GitHub Pages
- AWS S3 + CloudFront
- Any static file server

### Environment-Specific Builds

```bash
# Development build
ng build

# Production build
ng build --configuration production

# Staging build
ng build --configuration staging
```

## Troubleshooting

### Common Issues

**Wallet Not Connecting**
- Ensure MetaMask is installed and unlocked
- Check that you are on the correct network (Polygon Amoy for testing)
- Try refreshing the page

**Transaction Failing**
- Ensure you have enough MATIC for gas fees
- Check that you have approved the contract to spend your tokens
- Verify you are on the correct network

**Balance Not Updating**
- Wait a few seconds for blockchain confirmation
- Try manually refreshing the page
- Check browser console for errors

**Network Connection Issues**
- Verify your RPC URL is correct in environment configuration
- Check that Polygon Amoy testnet is operational
- Try switching networks in MetaMask

## Development Tips

### Hot Module Replacement

The Angular development server supports hot module replacement. Changes to components and services will automatically reload without a full page refresh.

### State Management

The application uses Angular signals for reactive state management. All services expose their state as signals for automatic component updates.

### Error Handling

All services implement comprehensive error handling with user-friendly notifications. Check the NotificationService for centralized error display.

### Console Logging

Development builds include console logging for debugging. Production builds have logging disabled for performance.

## Code Quality

### Linting

```bash
# Run linter
npm run lint

# Auto-fix issues
npm run lint -- --fix
```

### Formatting

```bash
# Format code with Prettier (if configured)
npm run format
```

## Additional Resources

- [Angular Documentation](https://angular.dev/)
- [Ethers.js Documentation](https://docs.ethers.org/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [MetaMask Documentation](https://docs.metamask.io/)
- [Polygon Documentation](https://docs.polygon.technology/)

## Contributing

When contributing to the frontend:

1. Follow Angular style guide
2. Write meaningful commit messages
3. Add tests for new features
4. Update documentation as needed
5. Ensure all tests pass before submitting

## License

This project is licensed under the MIT License.
