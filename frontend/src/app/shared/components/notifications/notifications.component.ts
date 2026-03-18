import { Component, inject } from '@angular/core';
import { NotificationService } from '@core/services/notifications/notification.service';
import { NotificationItemComponent } from './notification-item.component';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [NotificationItemComponent],
  template: `
    <div class="notifications-container fixed right-4 top-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      @for (toast of notificationService.toasts(); track toast.id) {
        <div class="pointer-events-auto">
          <app-notification-item [toast]="toast" />
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .notifications-container {
        max-width: 420px;
      }
    `,
  ],
})
export class NotificationsComponent {
  readonly notificationService = inject(NotificationService);
}
