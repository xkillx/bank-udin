import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WalletService } from '@core/services/wallet/wallet.service';
import { Web3Service } from '@core/services/web3/web3.service';

@Component({
  selector: 'app-wallet-connector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './wallet-connector.component.html',
  styleUrls: ['./wallet-connector.component.scss'],
})
export class WalletConnectorComponent {
  private walletService = inject(WalletService);
  private web3Service = inject(Web3Service);

  readonly isConnected = this.walletService.isConnected;
  readonly displayName = this.walletService.displayName;
  readonly isConnecting = this.walletService.isConnecting;
  readonly isCorrectNetwork = this.walletService.isCorrectNetwork;

  async connect(): Promise<void> {
    try {
      await this.walletService.connect();
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    }
  }

  disconnect(): void {
    this.walletService.disconnect();
  }
}
