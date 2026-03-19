import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FaucetComponent } from '@shared/components/faucet/faucet.component';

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
  imports: [CommonModule, RouterLink, FaucetComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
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
}
