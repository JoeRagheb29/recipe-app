import {
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { ProfileService } from '../../../core/services/profile';

@Component({
  selector: 'app-follow-button',
  standalone: false,
  styleUrl: './follow-button.css',
  templateUrl: './follow-button.html',
})
export class FollowButton implements OnInit, OnChanges, OnDestroy {
  @Input() userId = '';

  currentUid: string | null = null;
  isFollowing = false;
  isSaving = false;
  errorMessage = '';

  private subscriptions = new Subscription();
  private followSub?: Subscription;

  constructor(
    private authService: AuthService,
    private profileService: ProfileService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.firebaseUser$.subscribe((fbUser) => {
        this.currentUid = fbUser?.uid ?? null;
        this.cdr.markForCheck();
      })
    );

    this.watchFollowState();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userId'] && !changes['userId'].firstChange) {
      this.watchFollowState();
    }
  }

  ngOnDestroy(): void {
    this.followSub?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  toggleFollow(): void {
    if (!this.userId) {
      return;
    }

    if (!this.currentUid) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    if (this.isSaving || this.currentUid === this.userId) {
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';

    this.subscriptions.add(
      this.profileService.toggleFollow(this.userId).subscribe({
        next: () => {
          this.isSaving = false;
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('toggleFollow failed', error);
          const code = (error as { code?: string })?.code ?? '';
          if (code === 'permission-denied') {
            this.errorMessage =
              'Permission denied. Update Firestore rules to allow users/{userId}/followers.';
          } else {
            this.errorMessage = 'Unable to update follow status. Please try again.';
          }
          this.isSaving = false;
          this.cdr.markForCheck();
        },
      })
    );
  }

  private watchFollowState(): void {
    this.followSub?.unsubscribe();
    this.isFollowing = false;

    if (!this.userId) {
      return;
    }

    this.followSub = this.profileService.isFollowing(this.userId).subscribe({
      next: (following) => {
        this.isFollowing = following;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isFollowing = false;
        this.cdr.markForCheck();
      },
    });
  }
}
