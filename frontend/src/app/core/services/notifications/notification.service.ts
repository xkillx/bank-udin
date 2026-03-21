import { Injectable, signal } from '@angular/core';
import type { Toast, ToastType } from '../../models/toast.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private internalToasts = signal<Toast[]>([]);
  readonly toasts = this.internalToasts.asReadonly();

  /**
   * Show a toast notification
   * @param message - The message to display
   * @param type - The type of toast
   * @param duration - Auto-dismiss duration in milliseconds (default: 5000)
   * @returns The toast ID for manual dismissal
   */
  show(message: string, type: ToastType = 'info', duration: number = 5000): number {
    const toast: Toast = {
      id: Date.now() + Math.random(),
      message,
      type,
      timestamp: Date.now(),
    };

    // Keep only the last 2 toasts before adding the new one (max 3 visible)
    this.internalToasts.update((current) => [...current.slice(-2), toast]);

    // Auto-dismiss after duration
    if (duration > 0) {
      setTimeout(() => this.dismiss(toast.id), duration);
    }

    return toast.id;
  }

  /**
   * Show success toast
   */
  success(message: string): void {
    this.show(message, 'success');
  }

  /**
   * Show error toast
   */
  error(message: string): void {
    this.show(message, 'error');
  }

  /**
   * Show warning toast
   */
  warning(message: string): void {
    this.show(message, 'warning');
  }

  /**
   * Show info toast
   */
  info(message: string): void {
    this.show(message, 'info');
  }

  /**
   * Show blockchain confirmation notification with pending state
   * Returns toast ID for manual dismissal after confirmation
   */
  confirmingTransaction(
    action: 'deposit' | 'withdraw' | 'transfer' | 'stake' | 'unstake' | 'claim' | 'faucet',
    amount?: string
  ): number {
    const messages = {
      deposit: amount ? `Depositing ${amount} UDIN...` : 'Depositing UDIN...',
      withdraw: amount ? `Withdrawing ${amount} UDIN...` : 'Withdrawing UDIN...',
      transfer: amount ? `Transferring ${amount} UDIN...` : 'Transferring UDIN...',
      stake: amount ? `Staking ${amount} UDIN...` : 'Staking UDIN...',
      unstake: amount ? `Unstaking ${amount} UDIN...` : 'Unstaking UDIN...',
      claim: 'Claiming profits...',
      faucet: 'Claiming faucet...',
    };

    const message = `Waiting for blockchain confirmation... ${messages[action]}`;

    // Show with duration 0 (manual dismiss only)
    return this.show(message, 'info', 0);
  }

  /**
   * Manually dismiss a toast by ID
   */
  dismiss(id: number): void {
    this.internalToasts.update((current) => current.filter((toast) => toast.id !== id));
  }

  /**
   * Clear all toasts
   */
  clear(): void {
    this.internalToasts.set([]);
  }

  /**
   * Get toast icon based on type
   */
  getIcon(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'check_circle';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
    }
  }
}
