import { Component, input } from '@angular/core';
import { Review } from '../../../core/models/review';

@Component({
  selector: 'app-reviews-list',
  standalone: false,
  templateUrl: './reviews-list.html',
  styleUrl: './reviews-list.css',
})
export class ReviewsList {
  readonly reviews = input<Review[]>([]);
}
