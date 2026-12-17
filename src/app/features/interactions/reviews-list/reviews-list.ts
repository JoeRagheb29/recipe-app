import { Component, Input } from '@angular/core';
import { Review } from '../../../core/models/review';

@Component({
  selector: 'app-reviews-list',
  standalone: false,
  templateUrl: './reviews-list.html',
  styleUrl: './reviews-list.css',
})
export class ReviewsList {
  @Input() reviews: Review[] = [];
}
