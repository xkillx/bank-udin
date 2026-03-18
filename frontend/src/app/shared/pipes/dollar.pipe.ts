import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dollar',
  standalone: true,
})
export class DollarPipe implements PipeTransform {
  transform(value: string | number, decimals: number = 2): string {
    if (value === null || value === undefined) return '$0.00';

    const num = typeof value === 'string' ? parseFloat(value) : value;

    if (isNaN(num)) return '$0.00';

    return `$${num.toFixed(decimals)}`;
  }
}
