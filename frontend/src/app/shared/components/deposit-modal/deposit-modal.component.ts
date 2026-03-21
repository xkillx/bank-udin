import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BankService } from '@core/services/bank/bank.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';
import { LoadingButtonComponent } from '../loading-button/loading-button.component';

@Component({
  selector: 'app-deposit-modal',
  standalone: true,
  imports: [CommonModule, LoadingButtonComponent],
  templateUrl: './deposit-modal.component.html',
  styleUrls: ['./deposit-modal.component.scss'],
})
export class DepositModalComponent {
  private bankService = inject(BankService);
  private walletService = inject(WalletService);
  private transactionHistory = inject(TransactionHistoryService);

  // UI state
  readonly isOpen = signal(false);
  readonly amount = signal<string>('');
  readonly lastTxHash = signal<string | null>(null);
  readonly isApproved = signal(false);

  // Data from services
  readonly walletBalance = this.walletService.tokenBalance;
  readonly bankBalance = this.bankService.bankBalance;
  readonly isLoading = computed(() =>
    this.bankService.isLoading() || this.bankService.isApproving()
  );

  // Computed
  readonly canDeposit = computed(() => {
    const amountValue = parseFloat(this.amount() || '0');
    const walletBal = parseFloat(this.walletBalance());
    return (
      amountValue > 0 &&
      amountValue <= walletBal &&
      !this.isLoading() &&
      this.isApproved()
    );
  });

  readonly canApprove = computed(() => {
    return !this.isApproved() && !this.isLoading();
  });

  constructor() {
    // Refresh bank data when modal opens
    effect(() => {
      if (this.isOpen()) {
        this.bankService.refreshBankData();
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

      const approved = await this.bankService.checkApproval();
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
      await this.handleDeposit();
    }
  }

  private async handleApprove(): Promise<void> {
    try {
      const result = await this.bankService.approveBankContract();
      this.lastTxHash.set(result.txHash);
      this.isApproved.set(true);
    } catch (error) {
      console.error('Approval failed:', error);
    }
  }

  private async handleDeposit(): Promise<void> {
    const amountValue = this.amount();
    if (!amountValue) return;

    try {
      const result = await this.bankService.deposit(amountValue);
      this.lastTxHash.set(result.txHash);

      // Add to transaction history
      this.transactionHistory.addDeposit(result.txHash, amountValue);

      // Close modal after brief delay to show success
      setTimeout(() => this.close(), 2000);
    } catch (error) {
      console.error('Deposit failed:', error);
    }
  }

  getPolygonscanUrl(txHash: string): string {
    return `https://amoy.polygonscan.com/tx/${txHash}`;
  }
}
