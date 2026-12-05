import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import { NotificationService } from '../../../core/services/notification';

@Component({
  selector: 'app-rating-form',
  standalone: false,
  templateUrl: './rating-form.html',
  styleUrl: './rating-form.css',
})
export class RatingForm {
  private readonly authService = inject(AuthService);
  private readonly interactionService = inject(InteractionService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly recipeId = input.required<string>();

  readonly isLoggedIn = toSignal(this.authService.isLoggedIn$, { initialValue: false });
  readonly myReview = toSignal(
    toObservable(this.recipeId).pipe(switchMap((id) => this.interactionService.getMyReview(id))),
    { initialValue: undefined }
  );

  readonly selectedRating = signal(0);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal('');

  readonly reviewForm = new FormGroup({
    rating: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.min(1), Validators.max(5)],
    }),
    text: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  constructor() {
    effect(() => {
      const existing = this.myReview();
      if (existing) {
        this.selectedRating.set(existing.rating);
        this.reviewForm.reset({
          rating: existing.rating,
          text: existing.text ?? '',
        });
      } else {
        this.selectedRating.set(0);
        this.reviewForm.reset({ rating: 0, text: '' });
      }
    });
  }

  get currentUrl(): string {
    return this.router.url;
  }

  onRatingChange(rating: number): void {
    this.selectedRating.set(rating);
    this.reviewForm.controls.rating.setValue(rating);
  }

  onSubmit(): void {
    if (this.selectedRating() < 1 || this.reviewForm.invalid || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const text = this.reviewForm.controls.text.getRawValue();

    this.interactionService
      .saveReview(this.recipeId(), this.selectedRating(), text)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.notificationService.success('Review posted');
        },
        error: () => {
          this.errorMessage.set('Could not save your review. Please try again.');
        },
      });
  }
}
