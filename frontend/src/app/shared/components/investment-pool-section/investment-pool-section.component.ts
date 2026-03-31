import { Component, inject, signal, computed, effect, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvestmentPoolService } from '@core/services/investment-pool/investment-pool.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { BankService } from '@core/services/bank/bank.service';

@Component({
  selector: 'app-investment-pool-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './investment-pool-section.component.html',
  styleUrls: ['./investment-pool-section.component.scss'],
})
export class InvestmentPoolSectionComponent implements OnInit {
  private investmentPoolService = inject(InvestmentPoolService);
  private walletService = inject(WalletService);
  private bankService = inject(BankService);

  // UI state
  readonly showTooltip = signal(false);

  // Output events for parent component
  @Output() openStakeModalEvent = new EventEmitter<void>();
  @Output() openUnstakeModalEvent = new EventEmitter<void>();

  // Data from services - use computed to ensure change detection works
  readonly isConnected = this.walletService.isConnected;
  readonly poolStats = this.investmentPoolService.poolStats;
  readonly bankBalance = computed(() => this.bankService.bankBalance());
  readonly userStaked = computed(() => this.investmentPoolService.userStaked());
  readonly userPendingProfit = computed(() => this.investmentPoolService.userPendingProfit());
  readonly userPoolShare = computed(() => this.investmentPoolService.userPoolShare());
  readonly isLoading = computed(() =>
    this.investmentPoolService.isLoading() || this.investmentPoolService.isApproving()
  );
  readonly isClaiming = computed(() =>
    this.investmentPoolService.currentOperation() === 'claim'
  );

  // Computed values
  readonly hasStakedTokens = computed(() =>
    this.investmentPoolService.hasStakedTokens()
  );

  readonly hasPendingProfits = computed(() =>
    this.investmentPoolService.hasPendingProfits()
  );

  readonly canClaimProfit = computed(() =>
    this.hasPendingProfits() && !this.isLoading() && !this.isClaiming()
  );

  readonly poolShareDisplay = computed(() => {
    const share = this.userPoolShare();
    if (share === 0) return '0.00%';
    return share.toFixed(2) + '%';
  });

  constructor() {
    // Refresh pool and bank data when wallet connects
    effect(() => {
      if (this.isConnected()) {
        this.investmentPoolService.refreshPoolData();
        this.bankService.refreshBankData();
      }
    });
  }

  ngOnInit(): void {
    // Initial data load
    if (this.isConnected()) {
      this.investmentPoolService.refreshPoolData();
      this.bankService.refreshBankData();
    }
  }

  openStakeModal(): void {
    this.openStakeModalEvent.emit();
  }

  openUnstakeModal(): void {
    this.openUnstakeModalEvent.emit();
  }

  toggleTooltip(): void {
    this.showTooltip.update(value => !value);
  }

  closeTooltip(): void {
    this.showTooltip.set(false);
  }

  async claimProfit(): Promise<void> {
    try {
      await this.investmentPoolService.claimProfit();
    } catch (error) {
      console.error('Failed to claim profit:', error);
    }
  }

  getExplorerUrl(txHash: string): string {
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
