import { Injectable, inject, signal } from '@angular/core';
import { ContractsService } from '@core/services/web3/contracts.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { NotificationService } from '@core/services/notifications/notification.service';

@Injectable({
  providedIn: 'root',
})
export class BankService {
  private contractsService = inject(ContractsService);
  private walletService = inject(WalletService);
  private notifications = inject(NotificationService);

  // Loading states
  readonly isLoading = signal(false);
  readonly isApproving = signal(false);
  readonly currentOperation = signal<'deposit' | 'withdraw' | null>(null);

  // Bank data
  readonly bankBalance = signal<string>('0.00');
  readonly dailyLimit = signal<string>('1000.00');
  readonly remainingDailyLimit = signal<string>('1000.00');
  readonly isDailyLimitReached = signal(false);

  /**
   * Check if BankContract is approved to spend UDIN
   */
  async checkApproval(): Promise<boolean> {
    const address = this.walletService.address();
    if (!address) {
      throw new Error('Wallet not connected');
    }

    try {
      return await this.contractsService.checkBankApproval(address);
    } catch (error: any) {
      console.error('Failed to check approval:', error);
      throw error;
    }
  }

  /**
   * Approve BankContract to spend UDIN tokens
   */
  async approveBankContract(): Promise<{ txHash: string }> {
    if (this.isApproving()) {
      throw new Error('Approval already in progress');
    }

    this.isApproving.set(true);

    try {
      this.notifications.info('Approving BankContract... Please confirm the transaction in your wallet.');

      const txHash = await this.contractsService.approveBankContract();

      this.notifications.success('BankContract approved! You can now deposit UDIN tokens.');

      return { txHash };
    } catch (error: any) {
      console.error('Approval failed:', error);

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the approval in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to approve BankContract');
      }

      throw error;
    } finally {
      this.isApproving.set(false);
    }
  }

  /**
   * Deposit UDIN into bank
   */
  async deposit(amount: string): Promise<{ txHash: string; amount: string }> {
    if (this.isLoading()) {
      throw new Error('Transaction already in progress');
    }

    this.currentOperation.set('deposit');
    this.isLoading.set(true);

    let confirmingId: number | null = null;

    try {
      // Show confirming notification
      confirmingId = this.notifications.confirmingTransaction('deposit', amount);

      const txHash = await this.contractsService.deposit(amount);

      // Dismiss confirming notification
      if (confirmingId !== null) {
        this.notifications.dismiss(confirmingId);
      }

      this.notifications.success(`Successfully deposited ${amount} UDIN into your bank account.`);

      // Refresh balances after successful deposit
      await this.refreshBankData();
      await this.walletService.refreshBalances();

      return { txHash, amount };
    } catch (error: any) {
      console.error('Deposit failed:', error);

      // Dismiss confirming notification
      if (confirmingId !== null) {
        this.notifications.dismiss(confirmingId);
      }

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the deposit in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to deposit UDIN');
      }

      throw error;
    } finally {
      this.isLoading.set(false);
      this.currentOperation.set(null);
    }
  }

  /**
   * Withdraw UDIN from bank
   */
  async withdraw(amount: string): Promise<{ txHash: string; amount: string }> {
    if (this.isLoading()) {
      throw new Error('Transaction already in progress');
    }

    this.currentOperation.set('withdraw');
    this.isLoading.set(true);

    let confirmingId: number | null = null;

    try {
      // Show confirming notification
      confirmingId = this.notifications.confirmingTransaction('withdraw', amount);

      const txHash = await this.contractsService.withdraw(amount);

      // Dismiss confirming notification
      if (confirmingId !== null) {
        this.notifications.dismiss(confirmingId);
      }

      this.notifications.success(`Successfully withdrew ${amount} UDIN from your bank account.`);

      // Refresh balances after successful withdrawal
      await this.refreshBankData();
      await this.walletService.refreshBalances();

      return { txHash, amount };
    } catch (error: any) {
      console.error('Withdrawal failed:', error);

      // Dismiss confirming notification
      if (confirmingId !== null) {
        this.notifications.dismiss(confirmingId);
      }

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the withdrawal in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to withdraw UDIN');
      }

      throw error;
    } finally {
      this.isLoading.set(false);
      this.currentOperation.set(null);
    }
  }

  /**
   * Fetch bank balance for current user
   */
  async fetchBankBalance(): Promise<void> {
    const address = this.walletService.address();
    if (!address) {
      this.bankBalance.set('0.00');
      return;
    }

    try {
      const balance = await this.contractsService.getBankBalance(address);
      console.log('Bank balance fetched:', balance);
      this.bankBalance.set(balance);
    } catch (error: any) {
      console.error('Failed to fetch bank balance:', error);
      this.bankBalance.set('0.00');
    }
  }

  /**
   * Fetch remaining daily withdrawal limit
   */
  async fetchDailyLimit(): Promise<void> {
    const address = this.walletService.address();
    if (!address) {
      this.remainingDailyLimit.set('1000.00');
      this.isDailyLimitReached.set(false);
      return;
    }

    try {
      const remaining = await this.contractsService.getRemainingDailyLimit(address);
      this.remainingDailyLimit.set(remaining);

      const limit = 1000; // From environment config
      const remainingNum = parseFloat(remaining);
      this.isDailyLimitReached.set(remainingNum <= 0);
    } catch (error: any) {
      console.error('Failed to fetch daily limit:', error);
      this.remainingDailyLimit.set('1000.00');
      this.isDailyLimitReached.set(false);
    }
  }

  /**
   * Refresh all bank data
   */
  async refreshBankData(): Promise<void> {
    await Promise.all([
      this.fetchBankBalance(),
      this.fetchDailyLimit()
    ]);
  }

  /**
   * Get formatted daily limit info
   */
  getDailyLimitInfo(): {
    limit: string;
    remaining: string;
    used: string;
    progress: number;
    isNearLimit: boolean;
  } {
    const limit = 1000;
    const remaining = parseFloat(this.remainingDailyLimit());
    const used = limit - remaining;
    const progress = (used / limit) * 100;

    return {
      limit: limit.toFixed(2),
      remaining: remaining.toFixed(2),
      used: used.toFixed(2),
      progress,
      isNearLimit: progress >= 80
    };
  }
}
