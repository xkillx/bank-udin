import { inject, Injectable, signal, effect } from '@angular/core';
import { ContractsService } from '../web3/contracts.service';
import { WalletService } from '../wallet/wallet.service';
import { NotificationService } from '../notifications/notification.service';

interface FaucetInfo {
  canClaim: boolean;
  nextClaimTime: number;
  remainingTime: number;
  totalClaims: number;
  lastClaimTime: number;
}

@Injectable({
  providedIn: 'root',
})
export class FaucetService {
  private contractsService = inject(ContractsService);
  private walletService = inject(WalletService);
  private notifications = inject(NotificationService);

  // State signals
  readonly isLoading = signal(false);
  readonly canClaim = signal(false);
  readonly nextClaimTime = signal<number>(0);
  readonly remainingTime = signal<number>(0);
  readonly totalClaims = signal<number>(0);
  readonly lastClaimTime = signal<number>(0);

  // Countdown interval reference
  private countdownInterval: ReturnType<typeof setInterval> | null = null;

  // Auto-refresh on wallet connection changes
  constructor() {
    effect(() => {
      const isConnected = this.walletService.isConnected();
      const address = this.walletService.address();

      if (isConnected && address) {
        // Refresh faucet info when wallet connects
        this.refreshFaucetInfo();
      } else {
        // Reset state when wallet disconnects
        this.resetState();
      }
    });
  }

  /**
   * Refresh faucet information from blockchain
   */
  async refreshFaucetInfo(): Promise<void> {
    const address = this.walletService.address();
    if (!address) return;

    try {
      const info = await this.contractsService.getFaucetInfo(address);

      this.canClaim.set(info.canClaim);
      this.nextClaimTime.set(info.nextClaimTime);
      this.totalClaims.set(info.claims);
      this.lastClaimTime.set(info.lastClaimTime);

      // Calculate remaining time
      if (!info.canClaim && info.nextClaimTime > 0) {
        const now = Math.floor(Date.now() / 1000);
        const remaining = Math.max(0, info.nextClaimTime - now);
        this.remainingTime.set(remaining);

        // Start countdown if not already running
        if (this.countdownInterval === null && remaining > 0) {
          this.startCountdown();
        }
      } else {
        this.remainingTime.set(0);
        // Stop countdown if eligible
        if (this.countdownInterval !== null) {
          this.stopCountdown();
        }
      }
    } catch (error) {
      console.error('Error refreshing faucet info:', error);
    }
  }

  /**
   * Claim tokens from faucet
   */
  async claimFromFaucet(): Promise<{ txHash: string }> {
    const address = this.walletService.address();
    if (!address) {
      throw new Error('Wallet not connected');
    }

    if (!this.canClaim()) {
      throw new Error('Not eligible to claim from faucet');
    }

    this.isLoading.set(true);

    try {
      const tx = await (this.contractsService as any).claimFromFaucetTx();
      const receipt = await tx.wait();

      // Show success notification with transaction hash
      this.notifications.success(
        `Faucet Claim Successful! 100 UDIN has been added to your wallet. TX: ${receipt.hash.slice(0, 10)}...${receipt.hash.slice(-8)}`
      );

      // Refresh faucet info after successful claim
      await this.refreshFaucetInfo();

      // Refresh wallet balances to show updated token balance
      await this.walletService.refreshBalances();

      return { txHash: receipt.hash };
    } catch (error: any) {
      console.error('Faucet claim failed:', error);

      // Parse specific errors from contract
      let errorMessage = 'Please try again later.';
      if (error.message?.includes('FaucetCooldownNotExpired')) {
        errorMessage = 'You must wait 24 hours between claims.';
      } else if (error.message?.includes('ContractPaused')) {
        errorMessage = 'Faucet is currently paused for maintenance.';
      } else if (error.message?.includes('MaxSupplyReached')) {
        errorMessage = 'Faucet has reached maximum supply.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      // Show error notification
      this.notifications.error(
        `Faucet Claim Failed: ${errorMessage}`
      );

      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Start countdown timer for cooldown
   */
  private startCountdown(): void {
    // Clear any existing interval
    if (this.countdownInterval !== null) {
      this.stopCountdown();
    }

    // Update remaining time every second
    this.countdownInterval = setInterval(() => {
      const current = this.remainingTime();
      if (current <= 0) {
        this.remainingTime.set(0);
        this.canClaim.set(true);
        this.stopCountdown();
        return;
      }

      this.remainingTime.set(current - 1);

      // When countdown reaches 0, refresh from blockchain
      if (current === 1) {
        this.refreshFaucetInfo();
      }
    }, 1000);
  }

  /**
   * Stop countdown timer
   */
  private stopCountdown(): void {
    if (this.countdownInterval !== null) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }

  /**
   * Format remaining time for display
   */
  formatRemainingTime(): string {
    const seconds = this.remainingTime();
    if (seconds === 0) return 'Available now';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  /**
   * Reset state to initial values
   */
  private resetState(): void {
    this.stopCountdown();
    this.canClaim.set(false);
    this.nextClaimTime.set(0);
    this.remainingTime.set(0);
    this.totalClaims.set(0);
    this.lastClaimTime.set(0);
    this.isLoading.set(false);
  }

  /**
   * Cleanup on service destroy
   */
  ngOnDestroy(): void {
    this.stopCountdown();
  }
}
