import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { Recipe } from '../../../core/models/recipe';
import { Review } from '../../../core/models/review';
import { InteractionService } from '../../../core/services/interaction';
import { RecipeService } from '../../../core/services/recipe';

@Component({
  selector: 'app-recipe-details',
  standalone: false,
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.css',
})
export class RecipeDetails implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly recipeService = inject(RecipeService);
  private readonly interactionService = inject(InteractionService);
  private readonly destroyRef = inject(DestroyRef);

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
}
