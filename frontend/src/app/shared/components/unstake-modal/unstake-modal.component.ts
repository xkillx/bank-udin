import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvestmentPoolService } from '@core/services/investment-pool/investment-pool.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';
import { LoadingButtonComponent } from '../loading-button/loading-button.component';

@Component({
  selector: 'app-unstake-modal',
  standalone: true,
  imports: [CommonModule, LoadingButtonComponent],
  templateUrl: './unstake-modal.component.html',
  styleUrls: ['./unstake-modal.component.scss'],
})
export class UnstakeModalComponent {
  private investmentPoolService = inject(InvestmentPoolService);
  private walletService = inject(WalletService);
  private transactionHistory = inject(TransactionHistoryService);

  // UI state
  readonly isOpen = signal(false);
  readonly amount = signal<string>('');
  readonly lastTxHash = signal<string | null>(null);

  // Data from services
  readonly userStaked = this.investmentPoolService.userStaked;
  readonly userPendingProfit = this.investmentPoolService.userPendingProfit;
  readonly isLoading = this.investmentPoolService.isLoading;
  readonly isUnstaking = computed(() =>
    this.investmentPoolService.currentOperation() === 'unstake'
  );

  // Computed
  readonly canUnstake = computed(() => {
    const amountValue = parseFloat(this.amount() || '0');
    const staked = parseFloat(this.userStaked());
    const validation = this.investmentPoolService.validateUnstakeAmount(this.amount() || '');
    return (
      validation.valid &&
      amountValue > 0 &&
      amountValue <= staked &&
      !this.isLoading()
    );
  });

  readonly validationError = computed(() => {
    const validation = this.investmentPoolService.validateUnstakeAmount(this.amount() || '');
    return validation.valid ? '' : validation.error || '';
  });

  readonly currentOperation = computed(() => {
    if (this.isUnstaking()) return 'Unstaking...';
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

  onAmountChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amount.set(value);
  }

  setMaxAmount(): void {
    const max = this.userStaked();
    this.amount.set(max);
  }

  async handleUnstake(): Promise<void> {
    const amountValue = this.amount();
    if (!amountValue) return;

    try {
      const result = await this.investmentPoolService.unstake(amountValue);
      this.lastTxHash.set(result.txHash);

      // Add to transaction history
      this.transactionHistory.addUnstake(result.txHash, amountValue);

      // Close modal after brief delay to show success
      setTimeout(() => this.close(), 2000);
    } catch (error) {
      console.error('Unstake failed:', error);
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
