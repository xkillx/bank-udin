import { Injectable, inject, signal, computed } from '@angular/core';
import { ContractsService } from '@core/services/web3/contracts.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { BankService } from '@core/services/bank/bank.service';
import { NotificationService } from '@core/services/notifications/notification.service';

@Injectable({
  providedIn: 'root',
})
export class InvestmentPoolService {
  private contractsService = inject(ContractsService);
  private walletService = inject(WalletService);
  private bankService = inject(BankService);
  private notifications = inject(NotificationService);

  // Loading states
  readonly isLoading = signal(false);
  readonly isApproving = signal(false);
  readonly currentOperation = signal<'stake' | 'unstake' | 'claim' | null>(null);

  // Pool data
  readonly poolStats = signal<{
    totalStaked: string;
    totalProfitDistributed: string;
    stakerCount: number;
  }>({
    totalStaked: '0',
    totalProfitDistributed: '0',
    stakerCount: 0,
  });

  // User stake data
  readonly userStaked = signal<string>('0.00');
  readonly userPendingProfit = signal<string>('0.00');
  readonly userTotalClaimed = signal<string>('0.00');
  readonly userPoolShare = signal<number>(0);

  // Check if InvestmentPool is approved to spend UDIN
  async checkApproval(): Promise<boolean> {
    const address = this.walletService.address();
    if (!address) {
      throw new Error('Wallet not connected');
    }

    try {
      return await this.contractsService.checkPoolApproval(address);
    } catch (error: any) {
      console.error('Failed to check approval:', error);
      throw error;
    }
  }

  /**
   * Approve InvestmentPool to spend UDIN tokens
   */
  async approvePoolContract(): Promise<{ txHash: string }> {
    if (this.isApproving()) {
      throw new Error('Approval already in progress');
    }

    this.isApproving.set(true);

    try {
      this.notifications.info('Approving InvestmentPool... Please confirm the transaction in your wallet.');

      const txHash = await this.contractsService.approvePoolContract();

      this.notifications.success('InvestmentPool approved! You can now stake UDIN tokens.');

      return { txHash };
    } catch (error: any) {
      console.error('Approval failed:', error);

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the approval in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to approve InvestmentPool');
      }

      throw error;
    } finally {
      this.isApproving.set(false);
    }
  }

  /**
   * Stake UDIN into investment pool (withdraws from bank first, then stakes)
   */
  async stake(amount: string): Promise<{ txHash: string; amount: string }> {
    if (this.isLoading()) {
      throw new Error('Transaction already in progress');
    }

    this.currentOperation.set('stake');
    this.isLoading.set(true);

    try {
      // First, withdraw from bank to wallet
      const bankBalance = parseFloat(this.bankService.bankBalance());
      if (bankBalance < parseFloat(amount)) {
        throw new Error('Insufficient bank balance. Please deposit more UDIN to your bank account.');
      }

      this.notifications.info(`Withdrawing ${amount} UDIN from bank... Please confirm the transaction in your wallet.`);
      const withdrawTxHash = await this.contractsService.withdraw(amount);

      // Wait a moment for the withdrawal to be processed
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Then stake to investment pool
      this.notifications.info(`Staking ${amount} UDIN... Please confirm the transaction in your wallet.`);
      const stakeTxHash = await this.contractsService.stake(amount);

      this.notifications.success(`Successfully staked ${amount} UDIN in the investment pool.`);

      // Wait for blockchain to update before refreshing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Refresh balances after successful stake
      console.log('Refreshing balances after stake...');
      await this.refreshPoolData();
      await this.bankService.refreshBankData();
      await this.walletService.refreshBalances();
      console.log('Balances refreshed successfully');

      return { txHash: stakeTxHash, amount };
    } catch (error: any) {
      console.error('Stake failed:', error);

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the transaction in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to stake UDIN');
      }

      throw error;
    } finally {
      this.isLoading.set(false);
      this.currentOperation.set(null);
    }
  }

  /**
   * Unstake UDIN from investment pool and deposit back to bank
   */
  async unstake(amount: string): Promise<{ txHash: string; amount: string }> {
    if (this.isLoading()) {
      throw new Error('Transaction already in progress');
    }

    this.currentOperation.set('unstake');
    this.isLoading.set(true);

    try {
      // First, unstake from pool to wallet
      this.notifications.info(`Unstaking ${amount} UDIN... Please confirm the transaction in your wallet.`);
      const unstakeTxHash = await this.contractsService.unstake(amount);

      // Wait a moment for the unstake to be processed
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Then deposit back to bank
      this.notifications.info(`Depositing ${amount} UDIN back to bank... Please confirm the transaction in your wallet.`);
      const depositTxHash = await this.contractsService.deposit(amount);

      this.notifications.success(`Successfully unstaked ${amount} UDIN and deposited to your bank account.`);

      // Wait for blockchain to update before refreshing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Refresh balances after successful unstake
      console.log('Refreshing balances after unstake...');
      await this.refreshPoolData();
      await this.bankService.refreshBankData();
      await this.walletService.refreshBalances();
      console.log('Balances refreshed successfully');

      return { txHash: unstakeTxHash, amount };
    } catch (error: any) {
      console.error('Unstake failed:', error);

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the unstake in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to unstake UDIN');
      }

      throw error;
    } finally {
      this.isLoading.set(false);
      this.currentOperation.set(null);
    }
  }

  /**
   * Claim profits from investment pool
   */
  async claimProfit(): Promise<{ txHash: string; amount: string }> {
    if (this.isLoading()) {
      throw new Error('Transaction already in progress');
    }

    this.currentOperation.set('claim');
    this.isLoading.set(true);

    try {
      const profitAmount = this.userPendingProfit();

      this.notifications.info(`Claiming ${profitAmount} UDIN in profits... Please confirm the transaction in your wallet.`);

      const txHash = await this.contractsService.claimProfit();

      this.notifications.success(`Successfully claimed ${profitAmount} UDIN in profits!`);

      // Refresh balances after successful claim
      await this.refreshPoolData();
      await this.walletService.refreshBalances();

      return { txHash, amount: profitAmount };
    } catch (error: any) {
      console.error('Claim profit failed:', error);

      // Handle user rejection
      if (error.code === 4001) {
        this.notifications.warning('You rejected the claim in your wallet.');
      } else {
        this.notifications.error(error.message || 'Failed to claim profits');
      }

      throw error;
    } finally {
      this.isLoading.set(false);
      this.currentOperation.set(null);
    }
  }

  /**
   * Fetch user's staked amount
   */
  async fetchUserStaked(): Promise<void> {
    const address = this.walletService.address();
    if (!address) {
      this.userStaked.set('0.00');
      return;
    }

    try {
      const staked = await this.contractsService.getStakedAmount(address);
      console.log('User staked amount:', staked);
      this.userStaked.set(staked);
    } catch (error: any) {
      console.error('Failed to fetch user staked amount:', error);
      this.userStaked.set('0.00');
    }
  }

  /**
   * Fetch user's pending profits
   */
  async fetchUserPendingProfit(): Promise<void> {
    const address = this.walletService.address();
    if (!address) {
      this.userPendingProfit.set('0.00');
      return;
    }

    try {
      const profit = await this.contractsService.getAvailableProfits(address);
      this.userPendingProfit.set(profit);
    } catch (error: any) {
      console.error('Failed to fetch user pending profit:', error);
      this.userPendingProfit.set('0.00');
    }
  }

  /**
   * Fetch user's pool share percentage
   */
  async fetchUserPoolShare(): Promise<void> {
    const address = this.walletService.address();
    if (!address) {
      this.userPoolShare.set(0);
      return;
    }

    try {
      const share = await this.contractsService.getPoolShare(address);
      this.userPoolShare.set(share);
    } catch (error: any) {
      console.error('Failed to fetch user pool share:', error);
      this.userPoolShare.set(0);
    }
  }

  /**
   * Fetch pool statistics
   */
  async fetchPoolStats(): Promise<void> {
    try {
      const stats = await this.contractsService.getPoolStats();

      this.poolStats.set({
        totalStaked: stats.totalStaked,
        totalProfitDistributed: stats.totalProfit,
        stakerCount: 0, // Will be updated from separate call
      });
    } catch (error: any) {
      console.error('Failed to fetch pool stats:', error);
      this.poolStats.set({
        totalStaked: '0',
        totalProfitDistributed: '0',
        stakerCount: 0,
      });
    }
  }

  /**
   * Refresh all pool and user data
   */
  async refreshPoolData(): Promise<void> {
    await Promise.all([
      this.fetchPoolStats(),
      this.fetchUserStaked(),
      this.fetchUserPendingProfit(),
      this.fetchUserPoolShare(),
    ]);
  }

  /**
   * Check if user has pending profits
   */
  hasPendingProfits(): boolean {
    const profit = parseFloat(this.userPendingProfit()) || 0;
    return profit > 0;
  }

  /**
   * Check if user has staked tokens
   */
  hasStakedTokens(): boolean {
    const staked = parseFloat(this.userStaked()) || 0;
    return staked > 0;
  }

  /**
   * Get pool share as formatted string
   */
  getFormattedPoolShare(): string {
    const share = this.userPoolShare();
    if (share === 0) return '0.0%';
    return share.toFixed(2) + '%';
  }

  /**
   * Get formatted pool stats for display
   */
  getPoolStatsDisplay() {
    return {
      totalStaked: parseFloat(this.poolStats().totalStaked).toFixed(2),
      totalProfit: parseFloat(this.poolStats().totalProfitDistributed).toFixed(2),
      stakerCount: this.poolStats().stakerCount,
    };
  }

  /**
   * Validate stake amount
   */
  validateStakeAmount(amount: string): { valid: boolean; error?: string } {
    const MIN_STAKE = 1;
    const MAX_STAKE = 100_000;

    const amountValue = parseFloat(amount);

    if (isNaN(amountValue) || amountValue <= 0) {
      return { valid: false, error: 'Please enter a valid amount' };
    }

    if (amountValue < MIN_STAKE) {
      return { valid: false, error: `Minimum stake is ${MIN_STAKE} UDIN` };
    }

    if (amountValue > MAX_STAKE) {
      return { valid: false, error: `Maximum stake is ${MAX_STAKE.toLocaleString()} UDIN` };
    }

    // Use bank balance instead of wallet balance for staking
    const bankBalance = parseFloat(this.bankService.bankBalance());
    if (amountValue > bankBalance) {
      return { valid: false, error: 'Insufficient bank balance. Please deposit UDIN to your bank account first.' };
    }

    return { valid: true };
  }

  /**
   * Validate unstake amount
   */
  validateUnstakeAmount(amount: string): { valid: boolean; error?: string } {
    const amountValue = parseFloat(amount);

    if (isNaN(amountValue) || amountValue <= 0) {
      return { valid: false, error: 'Please enter a valid amount' };
    }

    const staked = parseFloat(this.userStaked());
    if (amountValue > staked) {
      return { valid: false, error: 'Cannot unstake more than you have staked' };
    }

    return { valid: true };
  }
}
