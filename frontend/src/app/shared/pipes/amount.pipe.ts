import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'amount',
  standalone: true,
})
export class AmountPipe implements PipeTransform {
  transform(
    value: string | number,
    decimals: number = 2,
    symbol: string = 'UDIN'
  ): string {
    if (value === null || value === undefined) return `0.00 ${symbol}`;

    const num = typeof value === 'string' ? parseFloat(value) : value;

    if (isNaN(num)) return `0.00 ${symbol}`;

    return `${num.toFixed(decimals)} ${symbol}`;
  }
}
