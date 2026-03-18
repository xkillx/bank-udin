export interface Transaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  type: TransactionType;
  status: TransactionStatus;
  timestamp: Date;
  blockNumber?: number;
}

export enum TransactionType {
  DEPOSIT = 'deposit',
  WITHDRAW = 'withdraw',
  TRANSFER_IN = 'transfer_in',
  TRANSFER_OUT = 'transfer_out',
  STAKE = 'stake',
  UNSTAKE = 'unstake',
  CLAIM_PROFIT = 'claim_profit',
  FAUCET_CLAIM = 'faucet_claim',
}

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
}
