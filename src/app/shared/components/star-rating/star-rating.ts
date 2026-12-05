import { Component, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  standalone: false,
  templateUrl: './star-rating.html',
  styleUrl: './star-rating.css',
})
export class StarRating {
  readonly value = input<number>(0);
  readonly readonly = input<boolean>(false);
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  readonly valueChange = output<number>();

  readonly stars = [1, 2, 3, 4, 5] as const;
  readonly hovered = signal(0);

  readonly displayValue = computed(() =>
    this.readonly() ? Math.round(this.value()) : this.hovered() || this.value()
  );

  readonly iconSizeClass = computed(() => {
    switch (this.size()) {
      case 'sm':
        return '!text-[16px] !w-4 !h-4';
      case 'lg':
        return '!text-[24px] !w-6 !h-6';
      default:
        return '!text-[20px] !w-5 !h-5';
    }
  });

  selectStar(star: number): void {
    if (this.readonly()) {
      return;
    }
    this.valueChange.emit(star);
  }

  onMouseEnter(star: number): void {
    if (!this.readonly()) {
      this.hovered.set(star);
    }
  }

  onMouseLeave(): void {
    this.hovered.set(0);
  }
}
