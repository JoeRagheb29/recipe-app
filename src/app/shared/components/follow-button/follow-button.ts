import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, distinctUntilChanged, finalize, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { ProfileService } from '../../../core/services/profile';

@Component({
  selector: 'app-follow-button',
  standalone: false,
  styleUrl: './follow-button.css',
  templateUrl: './follow-button.html',
})
export class FollowButton {
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly userId = input.required<string>();

  readonly currentUid = toSignal(
    this.authService.firebaseUser$.pipe(map((fbUser) => fbUser?.uid ?? null)),
    { initialValue: null }
  );
  readonly isFollowing = toSignal(
    toObservable(this.userId).pipe(
      distinctUntilChanged(),
      switchMap((id) => this.profileService.isFollowing(id).pipe(catchError(() => of(false))))
    ),
    { initialValue: false }
  );
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  toggleFollow(): void {
    const targetId = this.userId();
    if (!targetId) {
      return;
    }

    const myUid = this.currentUid();
    if (!myUid) {
      void this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    if (this.isSaving() || myUid === targetId) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.profileService
      .toggleFollow(targetId)
      .pipe(
        finalize(() => {
          this.isSaving.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        error: (error: unknown) => {
          console.error('toggleFollow failed', error);
          const code =
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            typeof error.code === 'string'
              ? error.code
              : '';
          if (code === 'permission-denied') {
            this.errorMessage.set(
              'Permission denied. Update Firestore rules to allow users/{userId}/followers.'
            );
          } else {
            this.errorMessage.set('Unable to update follow status. Please try again.');
          }
        },
      });
  }
}
