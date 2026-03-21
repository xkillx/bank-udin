import { inject, Injectable, signal } from '@angular/core';
import { FaucetService } from '../faucet/faucet.service';
import { WalletService } from '../wallet/wallet.service';

export interface TransactionItem {
  id: string;
  type: string;
  amount: string;
  date: Date;
  timestamp: number;
  hash: string;
  kind: 'faucet' | 'stake' | 'unstake' | 'deposit' | 'withdraw' | 'transfer' | 'profit';
  status: 'pending' | 'success' | 'failed';
}

@Injectable({
  providedIn: 'root',
})
export class TransactionHistoryService {
  private faucetService = inject(FaucetService);
  private walletService = inject(WalletService);

  // State signals
  readonly transactions = signal<TransactionItem[]>([]);
  readonly isLoading = signal(false);

  // Local storage key
  private readonly STORAGE_KEY = 'bank-udin-transactions';

  constructor() {
    // Load transactions from localStorage on init
    this.loadFromStorage();

    // Clear old transactions (older than 30 days)
    this.cleanupOldTransactions();
  }

  /**
   * Add a faucet claim transaction
   */
  addFaucetClaim(txHash: string, amount: string = '100.00'): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: 'Claim Faucet',
      amount: `+${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'faucet',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Add a deposit transaction
   */
  addDeposit(txHash: string, amount: string): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: 'Deposit',
      amount: `-${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'deposit',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Add a withdraw transaction
   */
  addWithdraw(txHash: string, amount: string): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: 'Withdraw',
      amount: `+${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'withdraw',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Add a stake transaction
   */
  addStake(txHash: string, amount: string): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: 'Stake',
      amount: `-${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'stake',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Add an unstake transaction
   */
  addUnstake(txHash: string, amount: string): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: 'Unstake',
      amount: `+${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'unstake',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Add a profit claim transaction
   */
  addProfitClaim(txHash: string, amount: string): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: 'Claim Profit',
      amount: `+${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'profit',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Add a transfer transaction
   */
  addTransfer(
    txHash: string,
    amount: string,
    direction: 'in' | 'out',
    counterparty?: string
  ): void {
    const transaction: TransactionItem = {
      id: this.generateId(),
      type: direction === 'in' ? 'Transfer In' : 'Transfer Out',
      amount: `${direction === 'in' ? '+' : '-'}${amount} UDIN`,
      date: new Date(),
      timestamp: Date.now(),
      hash: txHash,
      kind: 'transfer',
      status: 'success',
    };

    this.addTransaction(transaction);
  }

  /**
   * Update transaction status
   */
  updateTransactionStatus(txHash: string, status: 'pending' | 'success' | 'failed'): void {
    const current = this.transactions();
    const updated = current.map(tx =>
      tx.hash === txHash ? { ...tx, status } : tx
    );
    this.transactions.set(updated);
    this.saveToStorage();
  }

  /**
   * Add a transaction to the history
   */
  addTransaction(transaction: TransactionItem): void {
    const current = this.transactions();
    const updated = [transaction, ...current];
    this.transactions.set(updated);
    this.saveToStorage();
  }

  /**
   * Get transactions filtered by wallet address
   */
  getTransactionsForWallet(address: string): TransactionItem[] {
    // For now, return all transactions since we're using localStorage
    // In the future, this could filter by wallet address
    return this.transactions();
  }

  /**
   * Get transactions filtered by kind
   */
  getTransactionsByKind(kind: TransactionItem['kind']): TransactionItem[] {
    return this.transactions().filter(tx => tx.kind === kind);
  }

  /**
   * Get recent transactions (last 10)
   */
  getRecentTransactions(limit: number = 10): TransactionItem[] {
    return this.transactions().slice(0, limit);
  }

  /**
   * Format transaction hash for display
   */
  formatTxHash(hash: string): string {
    return `${hash.slice(0, 6)}...${hash.slice(-6)}`;
  }

  /**
   * Get Polygonscan URL for transaction
   */
  getPolygonscanUrl(hash: string): string {
    return `https://amoy.polygonscan.com/tx/${hash}`;
  }

  /**
   * Format date for display
   */
  formatDate(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /**
   * Save transactions to localStorage
   */
  private saveToStorage(): void {
    try {
      const data = JSON.stringify(this.transactions());
      localStorage.setItem(this.STORAGE_KEY, data);
    } catch (error) {
      console.error('Error saving transactions to storage:', error);
    }
  }

  /**
   * Load transactions from localStorage
   */
  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        // Convert date strings back to Date objects
        const transactions = parsed.map((tx: any) => ({
          ...tx,
          date: new Date(tx.date),
        }));
        this.transactions.set(transactions);
      }
    } catch (error) {
      console.error('Error loading transactions from storage:', error);
    }
  }

  /**
   * Clean up old transactions (older than 30 days)
   */
  private cleanupOldTransactions(): void {
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const filtered = this.transactions().filter(
      tx => now - tx.timestamp < thirtyDaysMs
    );

    if (filtered.length < this.transactions().length) {
      this.transactions.set(filtered);
      this.saveToStorage();
    }
  }

  /**
   * Clear all transactions
   */
  clearAll(): void {
    this.transactions.set([]);
    this.saveToStorage();
  }

  /**
   * Generate unique ID for transaction
   */
  private generateId(): string {
    return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
