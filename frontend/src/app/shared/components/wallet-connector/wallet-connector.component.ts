import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WalletService } from '@core/services/wallet/wallet.service';

@Component({
  selector: 'app-wallet-connector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './wallet-connector.component.html',
  styleUrls: ['./wallet-connector.component.scss'],
})
export class WalletConnectorComponent {
  private walletService = inject(WalletService);

  readonly isConnected = this.walletService.isConnected;
  readonly displayName = this.walletService.displayName;
  readonly address = this.walletService.address;
  readonly isConnecting = this.walletService.isConnecting;
  readonly isCorrectNetwork = this.walletService.isCorrectNetwork;

  readonly loadingMessage = signal<string>('Connecting...');

  async connect(): Promise<void> {
    try {
      this.loadingMessage.set('Connecting...');
      await this.walletService.connect();
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      // Reset loading message on error
      this.loadingMessage.set('Connecting...');
    }
  }

  disconnect(): void {
    this.walletService.disconnect();
  }

  getLoadingText(): string {
    return this.loadingMessage();
  }
}
