import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BankService } from '@core/services/bank/bank.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';
import { LoadingButtonComponent } from '../loading-button/loading-button.component';

@Component({
  selector: 'app-withdraw-modal',
  standalone: true,
  imports: [CommonModule, LoadingButtonComponent],
  templateUrl: './withdraw-modal.component.html',
  styleUrls: ['./withdraw-modal.component.scss'],
})
export class WithdrawModalComponent {
  private bankService = inject(BankService);
  private walletService = inject(WalletService);
  private transactionHistory = inject(TransactionHistoryService);

  // UI state
  readonly isOpen = signal(false);
  readonly amount = signal<string>('');
  readonly lastTxHash = signal<string | null>(null);

  // Data from services
  readonly bankBalance = this.bankService.bankBalance;
  readonly remainingLimit = this.bankService.remainingDailyLimit;
  readonly dailyLimit = signal('1000.00');
  readonly isLoading = this.bankService.isLoading;

  constructor() {
    // Refresh bank data when modal opens
    effect(() => {
      if (this.isOpen()) {
        this.bankService.refreshBankData();
      }
    });
  }

  // Computed
  readonly usedLimit = computed(() => {
    const daily = parseFloat(this.dailyLimit());
    const remaining = parseFloat(this.remainingLimit());
    return (daily - remaining).toFixed(2);
  });

  readonly limitProgress = computed(() => {
    const daily = parseFloat(this.dailyLimit());
    const used = parseFloat(this.usedLimit());
    return daily > 0 ? (used / daily) * 100 : 0;
  });

  readonly isNearLimit = computed(() => {
    const progress = this.limitProgress();
    return progress >= 80; // Warning at 80% of daily limit
  });

  readonly hasDailyLimit = computed(() => {
    return parseFloat(this.dailyLimit()) > 0;
  });

  readonly errorMessage = computed(() => {
    const rawAmount = this.amount().trim();
    if (!rawAmount) {
      return null;
    }

    const amountValue = this.parseTokenAmount(rawAmount);
    const bankBal = this.parseTokenAmount(this.bankBalance());
    const remaining = this.parseTokenAmount(this.remainingLimit());

    if (amountValue <= 0) {
      return 'Enter a valid amount greater than 0';
    }
    if (amountValue > bankBal) {
      return 'Amount exceeds bank balance';
    }
    if (amountValue > remaining) {
      return 'Amount exceeds daily withdrawal limit';
    }
    return null;
  });

  readonly canWithdraw = computed(() => {
    const amountValue = this.parseTokenAmount(this.amount());
    return (
      amountValue > 0 &&
      !this.errorMessage() &&
      !this.isLoading()
    );
  });

  readonly maxWithdrawable = computed(() => {
    const bankBal = this.parseTokenAmount(this.bankBalance());
    const remaining = this.parseTokenAmount(this.remainingLimit());
    return Math.min(bankBal, remaining);
  });

  readonly actionButtonLabel = computed(() => {
    if (!this.amount().trim()) {
      return 'Enter amount to withdraw';
    }
    if (this.errorMessage()) {
      return 'Fix amount to continue';
    }
    return `Withdraw ${this.amount()} UDIN`;
  });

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
    this.amount.set(this.sanitizeAmountInput(value));
  }

  setMaxAmount(): void {
    // Set to minimum of bank balance and remaining limit
    const max = this.maxWithdrawable();
    this.amount.set(max > 0 ? this.formatInputAmount(max) : '0');
  }

  async handleWithdraw(): Promise<void> {
    const amountValue = this.amount();
    if (!amountValue || this.errorMessage()) return;

    try {
      const result = await this.bankService.withdraw(amountValue);
      this.lastTxHash.set(result.txHash);

      // Add to transaction history
      this.transactionHistory.addWithdraw(result.txHash, amountValue);

      // Close modal after brief delay to show success
      setTimeout(() => this.close(), 2000);
    } catch (error) {
      console.error('Withdrawal failed:', error);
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
