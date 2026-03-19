import { Component, inject, OnInit, computed, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FaucetService } from '@core/services/faucet/faucet.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';

@Component({
  selector: 'app-faucet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './faucet.component.html',
  styleUrls: ['./faucet.component.scss'],
})
export class FaucetComponent implements OnInit, OnDestroy {
  private faucetService = inject(FaucetService);
  private walletService = inject(WalletService);
  private transactionHistory = inject(TransactionHistoryService);

  // Expose signals for template
  readonly canClaim = this.faucetService.canClaim;
  readonly isLoading = this.faucetService.isLoading;
  readonly remainingTime = this.faucetService.remainingTime;
  readonly totalClaims = this.faucetService.totalClaims;
  readonly isConnected = this.walletService.isConnected;
  readonly remainingTimeText = computed(() => this.faucetService.formatRemainingTime());

  // Computed display text
  readonly buttonText = computed(() => {
    if (this.isLoading()) return 'Processing...';
    if (!this.canClaim()) return 'Cooldown active';
    return 'Claim 100 UDIN';
  });

  readonly buttonClass = computed(() => {
    if (!this.isConnected()) return 'btn-disabled';
    if (this.isLoading()) return 'btn-loading';
    if (!this.canClaim()) return 'btn-cooldown';
    return 'btn-claim';
  });

  readonly showStats = computed(() => this.totalClaims() > 0);

  ngOnInit(): void {
    // Faucet info is auto-loaded via service effect
  }

  async handleClaim(): Promise<void> {
    if (!this.canClaim() || this.isLoading()) return;

    try {
      const result = await this.faucetService.claimFromFaucet();
      // Add to transaction history
      this.transactionHistory.addFaucetClaim(result.txHash, '100.00');
    } catch (error) {
      console.error('Claim failed:', error);
    }
  }

  ngOnDestroy(): void {
    // Cleanup handled by service
  }
}
