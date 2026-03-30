export const environment = {
  production: false,
  network: 'polygon_amoy',
  rpc: {
    polygonAmoy: 'https://rpc-amoy.polygon.technology',
  },
  contracts: {
    // Deployed to Polygon Amoy Testnet (2026-03-31)
    udinToken: '0x39226D7Bf6230a4Ba6683cc94a3F6B84B28Dd509',
    bank: '0xd3A46Bb6a61c15f2C3Ced350414E35B989D8eF2c',
    investmentPool: '0x5D44F0f5F6f130DfAD2F0D499dA09eb0f3013c77',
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
