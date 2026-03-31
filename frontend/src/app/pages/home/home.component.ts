import { Component, ViewChild, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FaucetComponent } from '@shared/components/faucet/faucet.component';
import { DepositModalComponent } from '@shared/components/deposit-modal/deposit-modal.component';
import { WithdrawModalComponent } from '@shared/components/withdraw-modal/withdraw-modal.component';
import { InvestmentPoolSectionComponent } from '@shared/components/investment-pool-section/investment-pool-section.component';
import { StakeModalComponent } from '@shared/components/stake-modal/stake-modal.component';
import { UnstakeModalComponent } from '@shared/components/unstake-modal/unstake-modal.component';
import { TransactionHistoryService, TransactionItem } from '@core/services/transaction-history/transaction-history.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { BankService } from '@core/services/bank/bank.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FaucetComponent,
    DepositModalComponent,
    WithdrawModalComponent,
    InvestmentPoolSectionComponent,
    StakeModalComponent,
    UnstakeModalComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  @ViewChild(DepositModalComponent) depositModal?: DepositModalComponent;
  @ViewChild(WithdrawModalComponent) withdrawModal?: WithdrawModalComponent;
  @ViewChild(StakeModalComponent) stakeModal?: StakeModalComponent;
  @ViewChild(UnstakeModalComponent) unstakeModal?: UnstakeModalComponent;

  private walletService = inject(WalletService);
  private bankService = inject(BankService);
  readonly transactionHistory = inject(TransactionHistoryService);

  // Use signals from service
  readonly transactions = this.transactionHistory.transactions;
  readonly isLoading = this.transactionHistory.isLoading;

  // Balance display
  readonly tokenBalance = computed(() => this.walletService.tokenBalance());
  readonly bankBalance = computed(() => this.bankService.bankBalance());
  readonly totalBalance = computed(() => {
    const wallet = parseFloat(this.tokenBalance()) || 0;
    const bank = parseFloat(this.bankBalance()) || 0;
    return (wallet + bank).toFixed(2);
  });
  readonly usdValue = computed(() => {
    const balance = parseFloat(this.totalBalance()) || 0;
    return (balance * 1).toFixed(2); // 1 UDIN = $1 USD
  });
  readonly isLoadingBalance = computed(() => this.walletService.isLoadingBalances());

  async refreshBalance(): Promise<void> {
    await this.walletService.refreshBalances();
    await this.bankService.refreshBankData();
  }

  openDepositModal(): void {
    // Use setTimeout to ensure change detection has completed
    setTimeout(() => {
      if (this.depositModal) {
        this.depositModal.open();
      } else {
        console.warn('Deposit modal component not available');
      }
    });
  }

  openWithdrawModal(): void {
    // Use setTimeout to ensure change detection has completed
    setTimeout(() => {
      if (this.withdrawModal) {
        this.withdrawModal.open();
      } else {
        console.warn('Withdraw modal component not available');
      }
    });
  }

  openStakeModal(): void {
    setTimeout(() => {
      if (this.stakeModal) {
        this.stakeModal.open();
      } else {
        console.warn('Stake modal component not available');
      }
    });
  }

  openUnstakeModal(): void {
    setTimeout(() => {
      if (this.unstakeModal) {
        this.unstakeModal.open();
      } else {
        console.warn('Unstake modal component not available');
      }
    });
  }

  // Map transaction kind to icon
  getIcon(kind: TransactionItem['kind']): string {
    const iconMap = {
      faucet: 'water_drop',
      deposit: 'account_balance',
      withdraw: 'payments',
      stake: 'account_balance_wallet',
      unstake: 'account_balance_wallet',
      profit: 'trending_up',
      transfer: 'send',
    };
    return iconMap[kind] || 'receipt';
  }

  // Map transaction kind to icon class
  getIconClass(kind: TransactionItem['kind']): string {
    const classMap = {
      faucet: 'bg-primary/15 text-primary',
      deposit: 'bg-primary/15 text-primary',
      withdraw: 'bg-[#f3b332]/15 text-[#f3b332]',
      stake: 'bg-purple-500/15 text-purple-400',
      unstake: 'bg-purple-500/15 text-purple-400',
      profit: 'bg-emerald-400/15 text-emerald-300',
      transfer: 'bg-blue-500/15 text-blue-400',
    };
    return classMap[kind] || 'bg-slate-500/15 text-slate-400';
  }

  // Color code amounts
  getAmountClass(amount: string): string {
    return amount.startsWith('+')
      ? 'text-emerald-400'
      : 'text-slate-200';
  }

  // Status badge styling
  getStatusClass(status: TransactionItem['status']): string {
    const classMap = {
      success: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
      pending: 'border-yellow-400/30 bg-yellow-400/10 text-yellow-300',
      failed: 'border-red-400/30 bg-red-400/10 text-red-300',
    };
    return classMap[status] || 'border-slate-400/30 bg-slate-400/10 text-slate-300';
  }
}
