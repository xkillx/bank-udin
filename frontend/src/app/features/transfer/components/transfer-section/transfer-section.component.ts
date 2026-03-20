import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransferService } from '../../services/transfer.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { NotificationService } from '@core/services/notification/notification.service';
import type { TransferRequest, TransferValidationError } from '../../models/transfer-request.model';

@Component({
  selector: 'app-transfer-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transfer-section.component.html',
  styleUrls: ['./transfer-section.component.scss'],
})
export class TransferSectionComponent {
  private transferService = inject(TransferService);
  private walletService = inject(WalletService);
  private notificationService = inject(NotificationService);

  // Transfer request model
  readonly transferRequest = signal<TransferRequest>({
    to: '',
    amount: '',
    notes: '',
    saveAddress: false,
  });

  // UI state
  readonly showRecentAddresses = signal(false);
  readonly showConfirmationModal = signal(false);
  readonly isProcessing = computed(() => this.transferService.isTransferring());
  readonly isValidating = computed(() => this.transferService.isValidating());

  // Validation errors
  readonly addressError = signal<string>('');
  readonly amountError = signal<string>('');
  readonly addressValid = signal(false);

  // User data
  readonly userBalance = computed(() => this.transferService.userBalance());
  readonly recentAddresses = computed(() => this.transferService.recentTransfers());

  // Computed: Check if form is valid
  readonly canTransfer = computed(() => {
    const request = this.transferRequest();
    return (
      request.to.trim() !== '' &&
      request.amount.trim() !== '' &&
      !this.addressError() &&
      !this.amountError() &&
      this.addressValid() &&
      !this.isProcessing()
    );
  });

  constructor() {
    // Clear address dropdown when clicking outside
    effect(() => {
      if (this.showRecentAddresses()) {
        document.addEventListener('click', this.handleOutsideClick);
      } else {
        document.removeEventListener('click', this.handleOutsideClick);
      }
    });
  }

  /**
   * Validate recipient address on input
   */
  validateAddress(): void {
    const request = this.transferRequest();
    const address = request.to.trim();

    if (address === '') {
      this.addressError.set('');
      this.addressValid.set(false);
      return;
    }

    if (this.transferService.isValidAddress(address)) {
      // Check if it's user's own address
      const userAddress = this.transferService.userBalance() ? '' : ''; // We'll get this from wallet service
      this.addressError.set('');
      this.addressValid.set(true);
      this.showRecentAddresses.set(false);
    } else {
      this.addressError.set('Invalid Ethereum address format');
      this.addressValid.set(false);
    }
  }

  /**
   * Validate amount on input
   */
  validateAmount(): void {
    const request = this.transferRequest();
    const amount = request.amount.trim();

    if (amount === '') {
      this.amountError.set('');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      this.amountError.set('Amount must be greater than 0');
    } else {
      const balance = parseFloat(this.userBalance());
      if (numAmount > balance) {
        this.amountError.set(`Insufficient balance. Available: ${balance.toFixed(2)} UDIN`);
      } else {
        this.amountError.set('');
      }
    }
  }

  /**
   * Handle address input focus - show recent addresses
   */
  onAddressFocus(): void {
    if (this.transferRequest().to.trim() === '' && this.recentAddresses().length > 0) {
      this.showRecentAddresses.set(true);
    }
  }

  /**
   * Handle address paste event
   */
  onAddressPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedText = event.clipboardData?.getData('text') || '';
    const address = pastedText.trim();

    this.transferRequest.update(req => ({ ...req, to: address }));
    this.validateAddress();
  }

  /**
   * Select address from recent addresses
   */
  selectAddress(address: string): void {
    this.transferRequest.update(req => ({ ...req, to: address }));
    this.validateAddress();
    this.showRecentAddresses.set(false);
  }

  /**
   * Set MAX amount (entire balance)
   */
  setMaxAmount(): void {
    const balance = this.userBalance();
    const maxAmount = parseFloat(balance);
    if (maxAmount > 0) {
      this.transferRequest.update(req => ({ ...req, amount: maxAmount.toFixed(2) }));
      this.validateAmount();
    }
  }

  /**
   * Set 50% of balance
   */
  setHalfAmount(): void {
    const half = this.transferService.calculatePercentage(50);
    if (parseFloat(half) > 0) {
      this.transferRequest.update(req => ({ ...req, amount: half }));
      this.validateAmount();
    }
  }

  /**
   * Open confirmation modal
   */
  async openTransferModal(): Promise<void> {
    // Validate before showing modal
    const request = this.transferRequest();
    const errors = await this.transferService.validateTransfer(request);

    if (errors.length > 0) {
      errors.forEach(error => {
        if (error.field === 'to') {
          this.addressError.set(error.message);
        } else if (error.field === 'amount') {
          this.amountError.set(error.message);
        }
      });
      this.notificationService.error('Please fix the errors before proceeding');
      return;
    }

    // Show confirmation modal
    this.showConfirmationModal.set(true);
  }

  /**
   * Handle outside click to close dropdown
   */
  private handleOutsideClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement;
    if (!target.closest('.transfer-section__address-input')) {
      this.showRecentAddresses.set(false);
    }
  };

  /**
   * Get truncated address for display
   */
  truncateAddress(address: string): string {
    return this.transferService.truncateAddress(address);
  }
}
