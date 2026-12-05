import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';

@Component({
  selector: 'app-like-button',
  standalone: false,
  templateUrl: './like-button.html',
  styleUrl: './like-button.css',
})
export class LikeButton {
  private readonly authService = inject(AuthService);
  private readonly interactionService = inject(InteractionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly recipeId = input.required<string>();
  readonly likesCount = input<number>(0);

  readonly isLoggedIn = toSignal(this.authService.isLoggedIn$, { initialValue: false });
  readonly isLiked = toSignal(
    toObservable(this.recipeId).pipe(switchMap((id) => this.interactionService.isLiked(id))),
    { initialValue: false }
  );
  readonly isToggling = signal(false);

  onToggleLike(): void {
    if (!this.isLoggedIn()) {
      void this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    if (this.isToggling()) {
      return;
    }

    this.isToggling.set(true);
    this.interactionService
      .toggleLike(this.recipeId())
      .pipe(
        finalize(() => {
          this.isToggling.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }
}
