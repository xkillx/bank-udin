export const environment = {
  production: false,
  network: 'polygon_amoy',
  rpc: {
    polygonAmoy: 'https://rpc-amoy.polygon.technology',
  },
  contracts: {
    // TODO: Update these with actual deployed contract addresses
    udinToken: '0x0000000000000000000000000000000000000000',
    bank: '0x0000000000000000000000000000000000000000',
    investmentPool: '0x0000000000000000000000000000000000000000',
  },
  blockExplorer: 'https://amoy.polygonscan.com',
  chainId: 80002, // Polygon Amoy testnet (updated official Chain ID)
  faucet: {
    claimAmount: 100, // UDIN tokens per claim
    cooldownMinutes: 1440, // 24 hours
  },
  bank: {
    dailyWithdrawalLimit: 1000, // UDIN tokens per day
  },
  investmentPool: {
    profitShareRatio: 70, // 70% to investors, 30% to bank
  },
};
