import { Component, inject, input } from '@angular/core';
import type { Toast } from '@core/models/toast.model';
import { NotificationService } from '@core/services/notifications/notification.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-notification-item',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      [attr.data-type]="toast().type"
      class="notification-item group relative flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all"
    >
      <!-- Icon -->
      <div class="notification-icon flex size-5 shrink-0 items-center justify-center">
        <span class="material-symbols-outlined text-[18px]">{{ icon }}</span>
      </div>

      <!-- Message -->
      <p class="notification-message flex-1 text-sm font-medium">
        {{ toast().message }}
      </p>

      <!-- Close Button -->
      <button
        (click)="dismiss()"
        class="close-btn flex size-5 shrink-0 items-center justify-center rounded-lg transition-opacity hover:opacity-80"
        aria-label="Close notification"
      >
        <span class="material-symbols-outlined text-[16px]">close</span>
      </button>

      <!-- Progress Bar (for auto-dismiss) -->
      <div class="progress-bar absolute bottom-0 left-0 h-0.5 w-full animate-progress"></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        animation: slideIn 0.3s ease-out;
      }

      .notification-item {
        min-width: 320px;
        max-width: 400px;
      }

      .notification-item[data-type='success'] {
        background: rgba(16, 185, 129, 0.1);
        border-color: rgba(16, 185, 129, 0.3);
      }

      .notification-item[data-type='success'] .notification-icon {
        color: #10b981;
      }

      .notification-item[data-type='success'] .notification-message {
        color: #d1fae5;
      }

      .notification-item[data-type='error'] {
        background: rgba(239, 68, 68, 0.1);
        border-color: rgba(239, 68, 68, 0.3);
      }

      .notification-item[data-type='error'] .notification-icon {
        color: #ef4444;
      }

      .notification-item[data-type='error'] .notification-message {
        color: #fee2e2;
      }

      .notification-item[data-type='warning'] {
        background: rgba(245, 158, 11, 0.1);
        border-color: rgba(245, 158, 11, 0.3);
      }

      .notification-item[data-type='warning'] .notification-icon {
        color: #f59e0b;
      }

      .notification-item[data-type='warning'] .notification-message {
        color: #fef3c7;
      }

      .notification-item[data-type='info'] {
        background: rgba(59, 130, 246, 0.1);
        border-color: rgba(59, 130, 246, 0.3);
      }

      .notification-item[data-type='info'] .notification-icon {
        color: #3b82f6;
      }

      .notification-item[data-type='info'] .notification-message {
        color: #dbeafe;
      }

      .notification-item :host-context(.theme-light) [data-type='success'] {
        background: #d1fae5;
        border-color: #10b981;
      }

      .notification-item :host-context(.theme-light) [data-type='success'] .notification-message {
        color: #065f46;
      }

      .notification-item :host-context(.theme-light) [data-type='error'] {
        background: #fee2e2;
        border-color: #ef4444;
      }

      .notification-item :host-context(.theme-light) [data-type='error'] .notification-message {
        color: #991b1b;
      }

      .notification-item :host-context(.theme-light) [data-type='warning'] {
        background: #fef3c7;
        border-color: #f59e0b;
      }

      .notification-item :host-context(.theme-light) [data-type='warning'] .notification-message {
        color: #92400e;
      }

      .notification-item :host-context(.theme-light) [data-type='info'] {
        background: #dbeafe;
        border-color: #3b82f6;
      }

      .notification-item :host-context(.theme-light) [data-type='info'] .notification-message {
        color: #1e40af;
      }

      .close-btn {
        color: currentColor;
        opacity: 0.6;
      }

      .progress-bar {
        background: currentColor;
        opacity: 0.3;
      }

      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateX(100%);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      @keyframes progress {
        from {
          width: 100%;
        }
        to {
          width: 0%;
        }
      }

      .animate-progress {
        animation: progress 5s linear forwards;
      }
    `,
  ],
})
export class NotificationItemComponent {
  readonly toast = input.required<Toast>();
  private notificationService = inject(NotificationService);

  get icon(): string {
    return this.notificationService.getIcon(this.toast().type);
  }

  dismiss(): void {
    this.notificationService.dismiss(this.toast().id);
  }
}
