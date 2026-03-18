import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FaucetService } from '@core/services/faucet/faucet.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';

@Component({
  selector: 'app-faucet-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './faucet-modal.component.html',
  styleUrls: ['./faucet-modal.component.scss'],
})
export class FaucetModalComponent {
  readonly faucetService = inject(FaucetService);
  private walletService = inject(WalletService);
  private transactionHistory = inject(TransactionHistoryService);

  readonly isOpen = signal(false);
  readonly canClaim = this.faucetService.canClaim;
  readonly isLoading = this.faucetService.isLoading;
  readonly remainingTime = this.faucetService.remainingTime;
  readonly totalClaims = this.faucetService.totalClaims;
  readonly isConnected = this.walletService.isConnected;

  readonly buttonText = signal('Claim 100 UDIN');
  readonly lastTxHash = signal<string | null>(null);

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  async handleClaim(): Promise<void> {
    if (!this.canClaim() || this.isLoading()) return;

    try {
      const result = await this.faucetService.claimFromFaucet();
      this.lastTxHash.set(result.txHash);
      // Add to transaction history
      this.transactionHistory.addFaucetClaim(result.txHash, '100.00');
    } catch (error) {
      console.error('Claim failed:', error);
    }
  }

  getPolygonscanUrl(txHash: string): string {
    // Using Polygon Amoy testnet explorer
    return `https://amoy.polygonscan.com/tx/${txHash}`;
  }
}
