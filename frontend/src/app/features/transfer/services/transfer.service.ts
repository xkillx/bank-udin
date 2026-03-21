import { Injectable, signal, computed } from '@angular/core';
import { ContractsService } from '@core/services/web3/contracts.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';
import { NotificationService } from '@core/services/notification/notification.service';
import type {
  TransferRequest,
  TransferConfirmation,
  TransferValidationError,
} from '../models/transfer-request.model';

const RECENT_TRANSFERS_KEY = 'bank-udin-recent-transfers';
const MAX_RECENT_ADDRESSES = 10;

@Injectable({
  providedIn: 'root',
})
export class TransferService {
  private contractsService = inject(ContractsService);
  private walletService = inject(WalletService);
  private txHistoryService = inject(TransactionHistoryService);
  private notificationService = inject(NotificationService);

  // Loading states
  readonly isTransferring = signal(false);
  readonly isValidating = signal(false);

  // Recent transfers (for quick access)
  readonly recentTransfers = signal<string[]>([]);

  // Computed: User's UDIN balance
  readonly userBalance = computed(() => this.walletService.tokenBalance());

  constructor() {
    this.loadRecentTransfers();
  }

  /**
   * Validate transfer request
   * Checks address format, amount, and sufficient balance
   */
  async validateTransfer(request: TransferRequest): Promise<TransferValidationError[]> {
    this.isValidating.set(true);
    const errors: TransferValidationError[] = [];

    try {
      // Validate recipient address
      if (!request.to || request.to.trim() === '') {
        errors.push({
          field: 'to',
          message: 'Recipient address is required',
          isValid: false,
        });
      } else if (!this.isValidAddress(request.to)) {
        errors.push({
          field: 'to',
          message: 'Invalid Ethereum address format',
          isValid: false,
        });
      } else if (request.to.toLowerCase() === (this.walletService.address() || '').toLowerCase()) {
        errors.push({
          field: 'to',
          message: 'Cannot transfer to your own address',
          isValid: false,
        });
      }

      // Validate amount
      const amount = parseFloat(request.amount);
      if (isNaN(amount) || request.amount.trim() === '') {
        errors.push({
          field: 'amount',
          message: 'Amount is required',
          isValid: false,
        });
      } else if (amount <= 0) {
        errors.push({
          field: 'amount',
          message: 'Amount must be greater than 0',
          isValid: false,
        });
      } else {
        // Check sufficient balance
        const balance = parseFloat(this.userBalance());
        if (amount > balance) {
          errors.push({
            field: 'amount',
            message: `Insufficient balance. Available: ${balance.toFixed(2)} UDIN`,
            isValid: false,
          });
        }
      }
    } catch (error) {
      console.error('Error validating transfer:', error);
      errors.push({
        field: 'amount',
        message: 'Validation failed. Please try again.',
        isValid: false,
      });
    } finally {
      this.isValidating.set(false);
    }

    return errors;
  }

  /**
   * Execute transfer
   * Transfers UDIN tokens to the specified address
   */
  async executeTransfer(request: TransferRequest): Promise<TransferConfirmation> {
    this.isTransferring.set(true);

    let confirmingId: string | null = null;

    try {
      // Show confirming notification
      confirmingId = this.notificationService.confirmingTransaction('transfer', request.amount);

      // Execute transfer via ContractsService
      const txHash = await this.contractsService.transferTokens(request.to, request.amount);

      // Dismiss confirming notification
      if (confirmingId !== null) {
        this.notificationService.dismiss(confirmingId);
      }

      // Add to transaction history using the new addTransfer method
      this.txHistoryService.addTransfer(
        txHash,
        request.amount,
        'out', // outgoing transfer
        request.to
      );

      // Add to recent transfers
      this.addToRecentTransfers(request.to);

      // Show success notification
      this.notificationService.success(
        `Successfully transferred ${request.amount} UDIN to ${this.truncateAddress(request.to)}`
      );

      return {
        to: request.to,
        toTruncated: this.truncateAddress(request.to),
        amount: request.amount,
        amountFormatted: `${request.amount} UDIN`,
        txHash,
        timestamp: new Date(),
      };
    } catch (error: any) {
      console.error('Transfer failed:', error);

      // Dismiss confirming notification
      if (confirmingId !== null) {
        this.notificationService.dismiss(confirmingId);
      }

      this.notificationService.error(
        `Transfer failed: ${error.message || 'Unknown error'}`
      );
      throw error;
    } finally {
      this.isTransferring.set(false);
    }
  }

  /**
   * Validate Ethereum address format
   */
  isValidAddress(address: string): boolean {
    // Basic check: 0x followed by 40 hex characters
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }

  /**
   * Truncate address for display
   * Converts 0x1234...5678abcd to 0x1234...abcd
   */
  truncateAddress(address: string): string {
    if (!address || !this.isValidAddress(address)) {
      return address;
    }
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  /**
   * Add address to recent transfers
   */
  private addToRecentTransfers(address: string): void {
    const recent = this.recentTransfers();

    // Remove if already exists, add to front
    const filtered = recent.filter(a => a.toLowerCase() !== address.toLowerCase());
    const updated = [address, ...filtered].slice(0, MAX_RECENT_ADDRESSES);

    this.recentTransfers.set(updated);

    // Save to localStorage
    try {
      localStorage.setItem(RECENT_TRANSFERS_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Failed to save recent transfers:', error);
    }
  }

  /**
   * Load recent transfers from localStorage
   */
  loadRecentTransfers(): void {
    try {
      const stored = localStorage.getItem(RECENT_TRANSFERS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.recentTransfers.set(parsed);
        }
      }
    } catch (error) {
      console.error('Failed to load recent transfers:', error);
    }
  }

  /**
   * Clear recent transfers
   */
  clearRecentTransfers(): void {
    this.recentTransfers.set([]);
    try {
      localStorage.removeItem(RECENT_TRANSFERS_KEY);
    } catch (error) {
      console.error('Failed to clear recent transfers:', error);
    }
  }

  /**
   * Get formatted amount with UDIN label
   */
  formatAmount(amount: string): string {
    const num = parseFloat(amount);
    if (isNaN(num)) return '0 UDIN';
    return `${num.toFixed(2)} UDIN`;
  }

  /**
   * Calculate percentage of balance
   */
  calculatePercentage(percentage: number): string {
    const balance = parseFloat(this.userBalance());
    if (isNaN(balance) || balance <= 0) return '0';
    const result = (balance * percentage) / 100;
    return result.toFixed(2);
  }
}
