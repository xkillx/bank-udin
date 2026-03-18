import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './loading-spinner.component.html',
  styleUrls: ['./loading-spinner.component.scss'],
})
export class LoadingSpinnerComponent {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly color = input<'primary' | 'secondary' | 'white'>('primary');

  getSizeClass(): string {
    const sizes = {
      sm: 'w-4 h-4',
      md: 'w-8 h-8',
      lg: 'w-12 h-12',
    };
    return sizes[this.size()];
  }

  getColorClass(): string {
    const colors = {
      primary: 'border-primary',
      secondary: 'border-secondary',
      white: 'border-white',
    };
    return colors[this.color()];
  }
}
