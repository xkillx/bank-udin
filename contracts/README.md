# Bank Udin Smart Contracts

> Foundry-based Solidity smart contracts for the Bank Udin platform

## Structure

```
contracts/
├── src/              # Solidity contract sources
│   ├── tokens/       # ERC20 token contracts
│   ├── bank/         # Banking contracts
│   ├── investment/   # Investment pool contracts
│   └── interfaces/   # Contract interfaces
├── script/           # Deployment scripts
├── test/             # Contract tests
├── lib/              # Dependencies (OpenZeppelin, etc.)
└── foundry.toml      # Foundry configuration
```

## Development

### Install Dependencies

```bash
cd contracts
forge install
```

### Build Contracts

```bash
forge build
```

### Run Tests

```bash
forge test
```

### Deploy to Polygon Amoy

```bash
cd contracts
forge script script/DeployUDIN.s.sol --rpc-url $POLYGON_AMOY_RPC_URL --broadcast --verify
```

## Contracts

- **UDINToken**: ERC-20 token with faucet functionality
- **BankContract**: Deposit/withdraw system (coming soon)
- **InvestmentPool**: Mudarabah investment model (coming soon)

## Environment Variables

Required environment variables (see `.env` in project root):

```env
POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY
PRIVATE_KEY=your_private_key_here
POLYGONSCAN_API_KEY=your_polygonscan_key
```

## Resources

- [Foundry Book](https://book.getfoundry.sh/)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Polygon Amoy Faucet](https://faucet.polygon.technology/)
