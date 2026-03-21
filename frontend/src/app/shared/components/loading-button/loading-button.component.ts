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
      primary: 'bg-primary hover:bg-primary-light text-dark-100',
      secondary: 'bg-slate-700 hover:bg-slate-600 text-white',
      danger: 'bg-red-500 hover:bg-red-600 text-white',
      success: 'bg-emerald-500 hover:bg-emerald-600 text-white',
    };
    return variants[this.variant()];
  }

  getSizeClass(): string {
    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2 text-base',
      lg: 'px-6 py-3 text-lg',
    };
    return sizes[this.size()];
  }
}
