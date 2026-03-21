import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvestmentPoolService } from '@core/services/investment-pool/investment-pool.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';
import { LoadingButtonComponent } from '../loading-button/loading-button.component';

@Component({
  selector: 'app-stake-modal',
  standalone: true,
  imports: [CommonModule, LoadingButtonComponent],
  templateUrl: './stake-modal.component.html',
  styleUrls: ['./stake-modal.component.scss'],
})
export class StakeModalComponent {
  private investmentPoolService = inject(InvestmentPoolService);
  private walletService = inject(WalletService);
  private transactionHistory = inject(TransactionHistoryService);

  // UI state
  readonly isOpen = signal(false);
  readonly amount = signal<string>('');
  readonly lastTxHash = signal<string | null>(null);
  readonly isApproved = signal(false);

  // Data from services
  readonly walletBalance = this.walletService.tokenBalance;
  readonly userStaked = this.investmentPoolService.userStaked;
  readonly isLoading = computed(() =>
    this.investmentPoolService.isLoading() || this.investmentPoolService.isApproving()
  );
  readonly isApproving = this.investmentPoolService.isApproving;
  readonly isStaking = computed(() =>
    this.investmentPoolService.currentOperation() === 'stake'
  );

  // Computed
  readonly canStake = computed(() => {
    const amountValue = parseFloat(this.amount() || '0');
    const walletBal = parseFloat(this.walletBalance());
    const validation = this.investmentPoolService.validateStakeAmount(this.amount() || '');
    return (
      validation.valid &&
      amountValue > 0 &&
      amountValue <= walletBal &&
      !this.isLoading() &&
      this.isApproved()
    );
  });

  readonly canApprove = computed(() => {
    const validation = this.investmentPoolService.validateStakeAmount(this.amount() || '');
    return validation.valid && !this.isApproved() && !this.isLoading();
  });

  readonly validationError = computed(() => {
    const validation = this.investmentPoolService.validateStakeAmount(this.amount() || '');
    return validation.valid ? '' : validation.error || '';
  });

  readonly currentOperation = computed(() => {
    if (this.isApproving()) return 'Approving...';
    if (this.isStaking()) return 'Staking...';
    return '';
  });

  constructor() {
    // Refresh pool data when modal opens
    effect(() => {
      if (this.isOpen()) {
        this.investmentPoolService.refreshPoolData();
      }
    });
  }

  open(): void {
    this.isOpen.set(true);
    this.amount.set('');
    this.lastTxHash.set(null);
    this.checkApproval();
  }

  close(): void {
    this.isOpen.set(false);
    this.amount.set('');
    this.lastTxHash.set(null);
  }

  closeOnOverlay(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  async checkApproval(): Promise<void> {
    try {
      const address = this.walletService.address();
      if (!address) return;

      const approved = await this.investmentPoolService.checkApproval();
      this.isApproved.set(approved);
    } catch (error) {
      console.error('Failed to check approval:', error);
      this.isApproved.set(false);
    }
  }

  onAmountChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amount.set(value);
  }

  setMaxAmount(): void {
    const max = this.walletBalance();
    this.amount.set(max);
  }

  async handleAction(): Promise<void> {
    if (!this.isApproved()) {
      await this.handleApprove();
    } else {
      await this.handleStake();
    }
  }

  private async handleApprove(): Promise<void> {
    try {
      const result = await this.investmentPoolService.approvePoolContract();
      this.lastTxHash.set(result.txHash);
      this.isApproved.set(true);
    } catch (error) {
      console.error('Approval failed:', error);
    }
  }

  private async handleStake(): Promise<void> {
    const amountValue = this.amount();
    if (!amountValue) return;

    try {
      const result = await this.investmentPoolService.stake(amountValue);
      this.lastTxHash.set(result.txHash);

      // Add to transaction history
      this.transactionHistory.addStake(result.txHash, amountValue);

      // Close modal after brief delay to show success
      setTimeout(() => this.close(), 2000);
    } catch (error) {
      console.error('Stake failed:', error);
    }
  }

  getPolygonscanUrl(txHash: string): string {
    return `https://amoy.polygonscan.com/tx/${txHash}`;
  }

  formatNumber(value: string): string {
    const num = parseFloat(value) || 0;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
}
