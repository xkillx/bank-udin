import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'address',
  standalone: true,
})
export class AddressPipe implements PipeTransform {
  transform(value: string, startChars: number = 6, endChars: number = 4): string {
    if (!value) return '';
    if (value.length <= startChars + endChars) return value;

    return `${value.slice(0, startChars)}...${value.slice(-endChars)}`;
  }
}
