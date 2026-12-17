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
  selector: 'app-save-button',
  standalone: false,
  templateUrl: './save-button.html',
  styleUrl: './save-button.css',
})
export class SaveButton implements OnInit, OnChanges, OnDestroy {
  @Input() recipeId = '';

  isLoggedIn = false;
  isSaved = false;
  isToggling = false;

  private subscriptions = new Subscription();
  private saveSub?: Subscription;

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

    this.watchSavedState();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recipeId'] && !changes['recipeId'].firstChange) {
      this.watchSavedState();
    }
  }

  ngOnDestroy(): void {
    this.saveSub?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  onToggleSave(): void {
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
      this.interactionService.toggleSave(this.recipeId).subscribe({
        next: () => {
          this.isToggling = false;
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('toggleSave failed', error);
          this.isToggling = false;
          this.cdr.markForCheck();
        },
      })
    );
  }

  private watchSavedState(): void {
    this.saveSub?.unsubscribe();
    this.isSaved = false;

    if (!this.recipeId) {
      return;
    }

    this.saveSub = this.interactionService.isSaved(this.recipeId).subscribe((saved) => {
      this.isSaved = saved;
      this.cdr.markForCheck();
    });
  }
}
