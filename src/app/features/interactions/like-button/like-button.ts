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
import { InteractionService } from '../../../core/services/interaction';

@Component({
  selector: 'app-like-button',
  standalone: false,
  templateUrl: './like-button.html',
  styleUrl: './like-button.css',
})
export class LikeButton implements OnInit, OnChanges, OnDestroy {
  @Input() recipeId = '';
  @Input() likesCount = 0;

  isLoggedIn = false;
  isLiked = false;
  isToggling = false;

  private subscriptions = new Subscription();
  private likeSub?: Subscription;

  constructor(
    private authService: AuthService,
    private interactionService: InteractionService,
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

    this.watchLikeState();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recipeId'] && !changes['recipeId'].firstChange) {
      this.watchLikeState();
    }
  }

  ngOnDestroy(): void {
    this.likeSub?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  onToggleLike(): void {
    if (!this.isLoggedIn) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    if (this.isToggling) {
      return;
    }

    this.isToggling = true;
    this.subscriptions.add(
      this.interactionService.toggleLike(this.recipeId).subscribe({
        next: () => {
          this.isToggling = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.isToggling = false;
          this.cdr.markForCheck();
        },
      })
    );
  }

  private watchLikeState(): void {
    this.likeSub?.unsubscribe();
    this.isLiked = false;

    if (!this.recipeId) {
      return;
    }

    this.likeSub = this.interactionService.isLiked(this.recipeId).subscribe((liked) => {
      this.isLiked = liked;
      this.cdr.markForCheck();
    });
  }
}
