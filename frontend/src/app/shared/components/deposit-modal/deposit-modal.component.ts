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
    const amountValue = this.parseTokenAmount(this.amount());
    const walletBal = this.parseTokenAmount(this.walletBalance());
    return (
      amountValue > 0 &&
      amountValue <= walletBal &&
      !this.isLoading() &&
      this.isApproved()
    );
  });

  readonly errorMessage = computed(() => {
    const rawAmount = this.amount().trim();
    if (!rawAmount) {
      return null;
    }

    const amountValue = this.parseTokenAmount(rawAmount);
    const walletBal = this.parseTokenAmount(this.walletBalance());

    if (amountValue <= 0) {
      return 'Enter a valid amount greater than 0';
    }
    if (amountValue > walletBal) {
      return 'Amount exceeds wallet balance';
    }
    return null;
  });

  readonly depositButtonLabel = computed(() => {
    if (!this.amount().trim()) {
      return 'Enter amount to deposit';
    }
    if (this.errorMessage()) {
      return 'Fix amount to continue';
    }
    return `Deposit ${this.amount()} UDIN`;
  });

  readonly canApprove = computed(() => {
    return !this.isApproved() && !this.isLoading();
  });

  readonly hasAvailableBalance = computed(() => {
    return this.parseTokenAmount(this.walletBalance()) > 0;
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
    // Check approval status after a brief delay to ensure wallet is connected
    setTimeout(() => {
      this.checkApproval();
    }, 100);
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
    this.amount.set(this.sanitizeAmountInput(value));
  }

  setMaxAmount(): void {
    const max = this.parseTokenAmount(this.walletBalance());
    this.amount.set(max > 0 ? this.formatInputAmount(max) : '0');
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

      // Refresh bank balance after successful deposit
      await this.bankService.refreshBankData();

      // Close modal after brief delay to show success
      setTimeout(() => this.close(), 2000);
    } catch (error) {
      console.error('Deposit failed:', error);
    }
  }

  getPolygonscanUrl(txHash: string): string {
    return `https://amoy.polygonscan.com/tx/${txHash}`;
  }

  formatTokenAmount(value: string): string {
    const numericValue = this.parseTokenAmount(value);
    return numericValue.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    });
  }

  private sanitizeAmountInput(value: string): string {
    const cleaned = value.replace(/[^\d.]/g, '');
    const [whole, ...decimalParts] = cleaned.split('.');
    const decimals = decimalParts.join('').slice(0, 6);

    if (cleaned.startsWith('.')) {
      return decimals ? `0.${decimals}` : '0.';
    }

    return decimals ? `${whole}.${decimals}` : whole;
  }

  private parseTokenAmount(value: string): number {
    const sanitized = value.replace(/,/g, '').trim();
    const parsed = Number.parseFloat(sanitized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private formatInputAmount(value: number): string {
    if (!Number.isFinite(value)) {
      return '';
    }
    if (Number.isInteger(value)) {
      return value.toString();
    }
    return value.toFixed(6).replace(/\.?0+$/, '');
  }
}
