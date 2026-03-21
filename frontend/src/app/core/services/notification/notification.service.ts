import { Injectable, signal } from '@angular/core';

export interface Notification {
  id: string;
  message: string;
  type: NotificationType;
  duration?: number;
  timestamp: Date;
  isDismissible?: boolean;
}

export enum NotificationType {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  // Signal for notifications array
  readonly notifications = signal<Notification[]>([]);

  private notificationCounter = 0;

  /**
   * Show a success notification
   */
  success(message: string, duration: number = 5000): void {
    this.show({
      message,
      type: NotificationType.SUCCESS,
      duration,
    });
  }

  /**
   * Show an error notification
   */
  error(message: string, duration: number = 7000): void {
    this.show({
      message,
      type: NotificationType.ERROR,
      duration,
    });
  }

  /**
   * Show a warning notification
   */
  warning(message: string, duration: number = 6000): void {
    this.show({
      message,
      type: NotificationType.WARNING,
      duration,
    });
  }

  /**
   * Show an info notification
   */
  info(message: string, duration: number = 5000): void {
    this.show({
      message,
      type: NotificationType.INFO,
      duration,
    });
  }

  /**
   * Show a notification with transaction details
   */
  transaction(
    type: 'deposit' | 'withdraw' | 'transfer' | 'stake' | 'unstake' | 'claim',
    success: boolean,
    txHash?: string
  ): void {
    const messages = {
      deposit: {
        success: 'Deposit successful! UDIN tokens added to Bank.',
        error: 'Deposit failed. Please try again.',
      },
      withdraw: {
        success: 'Withdrawal successful! UDIN tokens transferred to your wallet.',
        error: 'Withdrawal failed. Please check your daily limit.',
      },
      transfer: {
        success: 'Transfer successful! UDIN tokens sent.',
        error: 'Transfer failed. Please check your balance.',
      },
      stake: {
        success: 'Staking successful! UDIN tokens added to investment pool.',
        error: 'Staking failed. Please try again.',
      },
      unstake: {
        success: 'Unstaking successful! UDIN tokens withdrawn from pool.',
        error: 'Unstaking failed. Please try again.',
      },
      claim: {
        success: 'Profits claimed successfully!',
        error: 'Claim failed. No profits available.',
      },
    };

    const message = messages[type][success ? 'success' : 'error'];
    const notificationType = success ? NotificationType.SUCCESS : NotificationType.ERROR;

    this.show({
      message,
      type: notificationType,
      duration: success ? 5000 : 7000,
      txHash,
    });
  }

  /**
   * Show a blockchain confirmation notification
   */
  confirming(message: string = 'Confirming transaction on blockchain...'): void {
    this.show({
      message,
      type: NotificationType.INFO,
      duration: 0, // Manual dismiss
    });
  }

  /**
   * Show blockchain confirmation notification with pending state
   * Returns notification ID for manual dismissal after confirmation
   */
  confirmingTransaction(
    action: 'deposit' | 'withdraw' | 'transfer' | 'stake' | 'unstake' | 'claim' | 'faucet',
    amount?: string
  ): string {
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

    return this.showPersistent({
      message,
      type: NotificationType.INFO,
      isDismissible: false,
    });
  }

  /**
   * Show a non-auto-dismissing notification
   * Returns notification ID for manual dismissal
   */
  private showPersistent(config: {
    message: string;
    type: NotificationType;
    isDismissible: boolean;
  }): string {
    const id = `notification-${this.notificationCounter++}`;
    const notification: Notification & { isDismissible: boolean } = {
      id,
      message: config.message,
      type: config.type,
      duration: 0, // Manual dismiss only
      timestamp: new Date(),
      isDismissible: config.isDismissible,
    };

    this.notifications.update((notifications) => [
      ...notifications,
      notification as any,
    ]);

    return id;
  }

  /**
   * Show a notification
   */
  private show(config: {
    message: string;
    type: NotificationType;
    duration?: number;
    txHash?: string;
  }): void {
    const notification: Notification = {
      id: `notification-${this.notificationCounter++}`,
      message: config.txHash
        ? `${config.message} <a href="${this.getExplorerUrl(config.txHash)}" target="_blank" class="underline">View Transaction</a>`
        : config.message,
      type: config.type,
      duration: config.duration ?? 5000,
      timestamp: new Date(),
    };

    // Add notification
    this.notifications.update((notifications) => [
      ...notifications,
      notification,
    ]);

    // Auto-dismiss if duration is set
    if (notification.duration && notification.duration > 0) {
      setTimeout(() => {
        this.dismiss(notification.id);
      }, notification.duration);
    }
  }

  /**
   * Dismiss a specific notification
   */
  dismiss(id: string): void {
    this.notifications.update((notifications) =>
      notifications.filter((n) => n.id !== id)
    );
  }

  /**
   * Dismiss all notifications
   */
  dismissAll(): void {
    this.notifications.set([]);
  }

  /**
   * Get blockchain explorer URL for transaction
   */
  private getExplorerUrl(txHash: string): string {
    return `https://amoy.polygonscan.com/tx/${txHash}`;
  }

  /**
   * Get CSS class for notification type
   */
  getNotificationClass(type: NotificationType): string {
    const baseClasses = 'p-4 rounded-lg shadow-lg border-l-4 max-w-md';

    const typeClasses = {
      [NotificationType.SUCCESS]: 'bg-background-card border-status-success text-status-success',
      [NotificationType.ERROR]: 'bg-background-card border-status-error text-status-error',
      [NotificationType.WARNING]: 'bg-background-card border-status-warning text-status-warning',
      [NotificationType.INFO]: 'bg-background-card border-status-info text-status-info',
    };

    return `${baseClasses} ${typeClasses[type]}`;
  }

  /**
   * Get icon for notification type
   */
  getNotificationIcon(type: NotificationType): string {
    const icons = {
      [NotificationType.SUCCESS]: '✓',
      [NotificationType.ERROR]: '✕',
      [NotificationType.WARNING]: '⚠',
      [NotificationType.INFO]: 'ℹ',
    };

    return icons[type];
  }
}
