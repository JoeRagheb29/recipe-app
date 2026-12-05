import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timeFormat',
  standalone: false,
})
export class TimeFormatPipe implements PipeTransform {
  /** Formats cooking duration in minutes as "25 min", "1 h", or "1 h 5 min". */
  transform(minutes: number | null | undefined): string {
    if (minutes === null || minutes === undefined || Number.isNaN(minutes) || minutes <= 0) {
      return '0 min';
    }

    const total = Math.round(minutes);
    const hours = Math.floor(total / 60);
    const remainingMinutes = total % 60;

    if (hours === 0) {
      return `${remainingMinutes} min`;
    }

    if (remainingMinutes === 0) {
      return `${hours} h`;
    }

    return `${hours} h ${remainingMinutes} min`;
  }
}
