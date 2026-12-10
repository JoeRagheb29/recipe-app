import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { Recipe } from '../../../core/models/recipe';
import { Review } from '../../../core/models/review';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import { NotificationService } from '../../../core/services/notification';
import { RecipeService } from '../../../core/services/recipe';
import {
  AddToPlanDialog,
  AddToPlanDialogData,
} from '../../../shared/components/add-to-plan-dialog/add-to-plan-dialog';

@Component({
  selector: 'app-recipe-details',
  standalone: false,
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.css',
})
export class RecipeDetails implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly authService = inject(AuthService);
  private readonly recipeService = inject(RecipeService);
  private readonly interactionService = inject(InteractionService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoggedIn = toSignal(this.authService.isLoggedIn$, { initialValue: false });
  readonly recipe = signal<Recipe | undefined>(undefined);
  readonly reviews = signal<Review[]>([]);
  readonly isLoading = signal(true);

  ngOnInit(): void {
    const id$ = this.route.paramMap.pipe(
      map((params) => params.get('id')),
      distinctUntilChanged()
    );

    id$
      .pipe(
        tap(() => {
          this.isLoading.set(true);
        }),
        switchMap((id) => {
          if (!id) {
            return of(undefined);
          }
          return this.recipeService.watchById(id).pipe(catchError(() => of(undefined)));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((recipe) => {
        this.recipe.set(recipe);
        this.isLoading.set(false);
      });

    id$
      .pipe(
        switchMap((id) => {
          if (!id) {
            return of([] as Review[]);
          }
          return this.interactionService
            .watchReviews(id)
            .pipe(catchError(() => of([] as Review[])));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((reviews) => {
        this.reviews.set(reviews);
      });
  }

  openAddToPlanDialog(recipeId: string): void {
    if (!this.isLoggedIn()) {
      void this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    const dialogRef = this.dialog.open<AddToPlanDialog, AddToPlanDialogData, boolean | undefined>(
      AddToPlanDialog,
      {
        width: '560px',
        maxWidth: '95vw',
        data: { recipeId },
      }
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((added) => {
        if (added) {
          this.notificationService.success('Added to your meal plan');
        }
      });
  }
}
