export const environment = {
  production: true,
  network: 'polygon_mainnet',
  rpc: {
    polygonAmoy: 'https://rpc-amoy.polygon.technology',
  },
  contracts: {
    // Deployed to Polygon Amoy Testnet (2026-03-31)
    // TODO: Update with mainnet addresses when deploying to production
    udinToken: '0x39226D7Bf6230a4Ba6683cc94a3F6B84B28Dd509',
    bank: '0xd3A46Bb6a61c15f2C3Ced350414E35B989D8eF2c',
    investmentPool: '0x5D44F0f5F6f130DfAD2F0D499dA09eb0f3013c77',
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
