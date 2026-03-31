import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvestmentPoolService } from '@core/services/investment-pool/investment-pool.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { BankService } from '@core/services/bank/bank.service';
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
  private bankService = inject(BankService);
  private transactionHistory = inject(TransactionHistoryService);

  // UI state
  readonly isOpen = signal(false);
  readonly amount = signal<string>('');
  readonly lastTxHash = signal<string | null>(null);
  readonly isApproved = signal(false);

  // Data from services - Use BANK balance for staking
  readonly bankBalance = computed(() => this.bankService.bankBalance());
  readonly userStaked = computed(() => this.investmentPoolService.userStaked());
  readonly isLoading = computed(() =>
    this.investmentPoolService.isLoading() || this.investmentPoolService.isApproving()
  );
  readonly isApproving = this.investmentPoolService.isApproving;
  readonly isStaking = computed(() =>
    this.investmentPoolService.currentOperation() === 'stake'
  );

  // Computed
  readonly canStake = computed(() => {
    const amountValue = this.parseTokenAmount(this.amount());
    const bankBal = this.parseTokenAmount(this.bankBalance());
    const validation = this.investmentPoolService.validateStakeAmount(this.amount() || '');
    return (
      validation.valid &&
      amountValue > 0 &&
      amountValue <= bankBal &&
      !this.isLoading() &&
      this.isApproved()
    );
  });

  readonly canApprove = computed(() => {
    return !this.isApproved() && !this.isLoading();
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

  readonly hasAvailableBalance = computed(() => {
    return this.parseTokenAmount(this.bankBalance()) > 0;
  });

  readonly stakeButtonLabel = computed(() => {
    if (!this.amount().trim()) {
      return 'Enter amount to stake';
    }
    if (this.validationError()) {
      return 'Fix amount to continue';
    }
    return `Stake ${this.amount()} UDIN`;
  });

  constructor() {
    // Refresh pool and bank data when modal opens
    effect(() => {
      if (this.isOpen()) {
        this.investmentPoolService.refreshPoolData();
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

      const approved = await this.investmentPoolService.checkApproval();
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
    const max = this.parseTokenAmount(this.bankBalance());
    this.amount.set(max > 0 ? this.formatInputAmount(max) : '0');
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
    const num = this.parseTokenAmount(value);
    return num.toLocaleString('en-US', {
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
