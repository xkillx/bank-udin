import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FaucetComponent } from '@shared/components/faucet/faucet.component';
import { DepositModalComponent } from '@shared/components/deposit-modal/deposit-modal.component';
import { WithdrawModalComponent } from '@shared/components/withdraw-modal/withdraw-modal.component';
import { InvestmentPoolSectionComponent } from '@shared/components/investment-pool-section/investment-pool-section.component';
import { StakeModalComponent } from '@shared/components/stake-modal/stake-modal.component';
import { UnstakeModalComponent } from '@shared/components/unstake-modal/unstake-modal.component';

type ActivityItem = {
  type: string;
  amount: string;
  date: string;
  hash: string;
  kind: 'faucet' | 'stake' | 'transfer';
};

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

  readonly activities: ActivityItem[] = [
    {
      type: 'Claim Faucet',
      amount: '+100.00 UDIN',
      date: 'Oct 24, 2023',
      hash: '0x7d2...f3a1',
      kind: 'faucet',
    },
    {
      type: 'Stake',
      amount: '-100.00 UDIN',
      date: 'Oct 24, 2023',
      hash: '0x4b1...c9e2',
      kind: 'stake',
    },
    {
      type: 'Transfer',
      amount: '-50.00 UDIN',
      date: 'Oct 23, 2023',
      hash: '0x1a9...b4c2',
      kind: 'transfer',
    },
  ];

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
}
