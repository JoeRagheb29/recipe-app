import {
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import { NotificationService } from '../../../core/services/notification';

@Component({
  selector: 'app-rating-form',
  standalone: false,
  templateUrl: './rating-form.html',
  styleUrl: './rating-form.css',
})
export class RatingForm implements OnInit, OnChanges, OnDestroy {
  @Input() recipeId = '';

  isLoggedIn = false;
  selectedRating = 0;
  isSubmitting = false;
  errorMessage = '';

  reviewForm = new FormGroup({
    rating: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.min(1), Validators.max(5)],
    }),
    text: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  private subscriptions = new Subscription();
  private reviewSub?: Subscription;

  constructor(
    private authService: AuthService,
    private interactionService: InteractionService,
    private notificationService: NotificationService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.isLoggedIn$.subscribe((loggedIn) => {
        this.isLoggedIn = loggedIn;
        this.cdr.markForCheck();
      })
    );

    this.watchMyReview();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recipeId'] && !changes['recipeId'].firstChange) {
      this.watchMyReview();
    }
  }

  ngOnDestroy(): void {
    this.reviewSub?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  get currentUrl(): string {
    return this.router.url;
  }

  onRatingChange(rating: number): void {
    this.selectedRating = rating;
    this.reviewForm.controls.rating.setValue(rating);
  }

  onSubmit(): void {
    if (this.selectedRating < 1 || this.reviewForm.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const text = this.reviewForm.controls.text.value;

    this.subscriptions.add(
      this.interactionService.saveReview(this.recipeId, this.selectedRating, text).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.notificationService.success('Review posted');
          this.cdr.markForCheck();
        },
        error: () => {
          this.isSubmitting = false;
          this.errorMessage = 'Could not save your review. Please try again.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  private watchMyReview(): void {
    this.reviewSub?.unsubscribe();

    if (!this.recipeId) {
      return;
    }

    this.reviewSub = this.interactionService.getMyReview(this.recipeId).subscribe((existing) => {
      if (existing) {
        this.selectedRating = existing.rating;
        this.reviewForm.reset({
          rating: existing.rating,
          text: existing.text ?? '',
        });
      } else {
        this.selectedRating = 0;
        this.reviewForm.reset({ rating: 0, text: '' });
      }
      this.cdr.markForCheck();
    });
  }
}
