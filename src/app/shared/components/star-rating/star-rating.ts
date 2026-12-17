import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  standalone: false,
  templateUrl: './star-rating.html',
  styleUrl: './star-rating.css',
})
export class StarRating {
  @Input() value = 0;
  @Input() readonly = false;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  @Output() valueChange = new EventEmitter<number>();

  stars = [1, 2, 3, 4, 5];
  hovered = 0;

  get displayValue(): number {
    return this.readonly ? Math.round(this.value) : this.hovered || this.value;
  }

  get iconSizeClass(): string {
    switch (this.size) {
      case 'sm':
        return '!text-[16px] !w-4 !h-4';
      case 'lg':
        return '!text-[24px] !w-6 !h-6';
      default:
        return '!text-[20px] !w-5 !h-5';
    }
  }

  selectStar(star: number): void {
    if (this.readonly) {
      return;
    }
    this.valueChange.emit(star);
  }

  onMouseEnter(star: number): void {
    if (!this.readonly) {
      this.hovered = star;
    }
  }

  onMouseLeave(): void {
    this.hovered = 0;
  }
}
