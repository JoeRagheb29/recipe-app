import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription, catchError, of } from 'rxjs';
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
export class RecipeDetails implements OnInit, OnDestroy {
  isLoggedIn = false;
  recipe: Recipe | undefined = undefined;
  reviews$: Observable<Review[]> = of([]);
  isLoading = true;

  private subscriptions = new Subscription();
  private recipeSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private authService: AuthService,
    private recipeService: RecipeService,
    private interactionService: InteractionService,
    private notificationService: NotificationService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.isLoggedIn$.subscribe((loggedIn) => {
        this.isLoggedIn = loggedIn;
        this.cdr.markForCheck();
      })
    );

    this.subscriptions.add(
      this.route.paramMap.subscribe((params) => {
        const id = params.get('id');
        this.loadRecipe(id);
      })
    );
  }

  ngOnDestroy(): void {
    this.recipeSub?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  openAddToPlanDialog(recipeId: string): void {
    if (!this.isLoggedIn) {
      this.router.navigate(['/auth/login'], {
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

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((added) => {
        if (added) {
          this.notificationService.success('Added to your meal plan');
        }
      })
    );
  }

  private loadRecipe(id: string | null): void {
    this.recipeSub?.unsubscribe();

    if (!id) {
      this.recipe = undefined;
      this.reviews$ = of([]);
      this.isLoading = false;
      this.cdr.markForCheck();
      return;
    }

    this.isLoading = true;
    this.reviews$ = this.interactionService.watchReviews(id).pipe(catchError(() => of([])));
    this.cdr.markForCheck();

    this.recipeSub = this.recipeService.watchById(id).subscribe({
      next: (recipe) => {
        this.recipe = recipe;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.recipe = undefined;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
    });
  }
}
