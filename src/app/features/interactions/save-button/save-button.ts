import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { EMPTY, catchError, finalize, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';

@Component({
  selector: 'app-save-button',
  standalone: false,
  templateUrl: './save-button.html',
  styleUrl: './save-button.css',
})
export class SaveButton {
  private readonly authService = inject(AuthService);
  private readonly interactionService = inject(InteractionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly recipeId = input.required<string>();

  readonly isLoggedIn = toSignal(this.authService.isLoggedIn$, { initialValue: false });
  readonly isSaved = toSignal(
    toObservable(this.recipeId).pipe(switchMap((id) => this.interactionService.isSaved(id))),
    { initialValue: false }
  );
  readonly isToggling = signal(false);

  onToggleSave(): void {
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
      .toggleSave(this.recipeId())
      .pipe(
        catchError((error: unknown) => {
          console.error('toggleSave failed', error);
          return EMPTY;
        }),
        finalize(() => {
          this.isToggling.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }
}
