import { Component, inject, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TransferService } from '../../services/transfer.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { LoadingButtonComponent } from '@shared/components/loading-button/loading-button.component';
import type { TransferRequest, TransferConfirmation } from '../../models/transfer-request.model';

@Component({
  selector: 'app-transfer-modal',
  standalone: true,
  imports: [CommonModule, LoadingButtonComponent],
  templateUrl: './transfer-modal.component.html',
  styleUrls: ['./transfer-modal.component.scss'],
})
export class TransferModalComponent {
  private transferService = inject(TransferService);
  private notificationService = inject(NotificationService);

  // Inputs
  readonly transferRequest = input.required<TransferRequest>();

  // Outputs
  readonly close = output<void>();
  readonly confirm = output<TransferConfirmation>();

  // UI State
  readonly isConfirming = signal(false);
  readonly confirmation = signal<TransferConfirmation | null>(null);

  // Computed
  readonly isProcessing = computed(() => this.transferService.isTransferring());

  /**
   * Handle modal close
   */
  closeModal(): void {
    if (!this.isConfirming()) {
      this.close.emit();
    }
  }

  /**
   * Handle overlay click
   */
  onOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  /**
   * Execute transfer
   */
  async executeTransfer(): Promise<void> {
    const request = this.transferRequest();

    // Validate one more time
    const errors = await this.transferService.validateTransfer(request);
    if (errors.length > 0) {
      this.notificationService.error('Please fix the errors before proceeding');
      return;
    }

    this.isConfirming.set(true);

    try {
      // Execute transfer
      const result = await this.transferService.executeTransfer(request);

      // Set confirmation result
      this.confirmation.set(result);

      // Emit confirm event
      this.confirm.emit(result);

      // Close modal after short delay to show success
      setTimeout(() => {
        this.closeModal();
      }, 2000);
    } catch (error: any) {
      console.error('Transfer failed:', error);
      this.notificationService.error(
        `Transfer failed: ${error.message || 'Unknown error'}`
      );
      this.isConfirming.set(false);
    }
  }

  /**
   * Get truncated address for display
   */
  getTruncatedAddress(address: string): string {
    return this.transferService.truncateAddress(address);
  }

  /**
   * Get formatted amount
   */
  getFormattedAmount(amount: string): string {
    return this.transferService.formatAmount(amount);
  }

  /**
   * Prevent event propagation
   */
  stopPropagation(event: Event): void {
    event.stopPropagation();
  }
}
