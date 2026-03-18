export interface Account {
  address: string;
  balance: string;
  bankBalance: string;
  investmentBalance: string;
  profitAvailable: string;
  poolShare: number;
}

export interface WalletInfo {
  address: string;
  chainId: number;
  balance: string;
  isConnected: boolean;
}

export interface NetworkInfo {
  chainId: number;
  name: string;
  rpcUrl: string;
  blockExplorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}
