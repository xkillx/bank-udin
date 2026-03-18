// Contract ABI interfaces for type-safe interactions
export interface UDINTokenContract {
  faucet(): Promise<void>;
  transfer(to: string, amount: bigint): Promise<void>;
  balanceOf(account: string): Promise<bigint>;
  approve(spender: string, amount: bigint): Promise<void>;
  allowance(owner: string, spender: string): Promise<bigint>;
}

export interface BankContract {
  deposit(amount: bigint): Promise<void>;
  withdraw(amount: bigint): Promise<void>;
  getBalance(account: string): Promise<bigint>;
  getDailyWithdrawn(account: string): Promise<bigint>;
  pause(): Promise<void>;
  unpause(): Promise<void>;
}

export interface InvestmentPoolContract {
  stake(amount: bigint): Promise<void>;
  unstake(amount: bigint): Promise<void>;
  distributeProfit(amount: bigint): Promise<void>;
  claimProfit(): Promise<void>;
  getUserStaked(account: string): Promise<bigint>;
  getUserProfit(account: string): Promise<bigint>;
  getTotalStaked(): Promise<bigint>;
  getTotalProfit(): Promise<bigint>;
  getUserShare(account: string): Promise<number>;
}

export interface ContractAddresses {
  udinToken: string;
  bank: string;
  investmentPool: string;
}
