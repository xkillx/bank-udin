import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';

@Component({
  selector: 'app-loading-button',
  standalone: true,
  imports: [CommonModule, LoadingSpinnerComponent],
  templateUrl: './loading-button.component.html',
  styleUrls: ['./loading-button.component.scss'],
})
export class LoadingButtonComponent {
  // Inputs
  readonly isLoading = input(false);
  readonly disabled = input(false);
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly loadingText = input('Processing...');
  readonly icon = input<string | null>(null);

  // Outputs
  readonly action = output<void>();

  // Computed
  readonly isDisabled = computed(() =>
    this.disabled() || this.isLoading()
  );

  handleClick(): void {
    if (!this.isDisabled()) {
      this.action.emit();
    }
  }

  getVariantClass(): string {
    const variants = {
      primary: 'variant-primary',
      secondary: 'variant-secondary',
      danger: 'variant-danger',
      success: 'variant-success',
    };
    return variants[this.variant()];
  }

  getSizeClass(): string {
    const sizes = {
      sm: 'size-sm',
      md: 'size-md',
      lg: 'size-lg',
    };
    return sizes[this.size()];
  }
}
