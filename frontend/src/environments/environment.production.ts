export const environment = {
  production: true,
  network: 'polygon_mainnet',
  rpc: {
    polygonAmoy: 'https://rpc-amoy.polygon.technology',
  },
  contracts: {
    // TODO: Update these with actual deployed contract addresses
    udinToken: '0x0000000000000000000000000000000000000000',
    bank: '0x0000000000000000000000000000000000000000',
    investmentPool: '0x0000000000000000000000000000000000000000',
  },
  blockExplorer: 'https://polygonscan.com',
  chainId: 137, // Polygon mainnet
  faucet: {
    claimAmount: 100,
    cooldownMinutes: 1440,
  },
  bank: {
    dailyWithdrawalLimit: 1000,
  },
  investmentPool: {
    profitShareRatio: 70,
  },
};
