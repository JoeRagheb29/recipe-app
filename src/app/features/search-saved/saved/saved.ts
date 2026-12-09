import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, map } from 'rxjs';
import { Recipe } from '../../../core/models/recipe';
import { InteractionService } from '../../../core/services/interaction';
import { RecipeService } from '../../../core/services/recipe';

@Component({
  selector: 'app-saved',
  standalone: false,
  templateUrl: './saved.html',
  styleUrl: './saved.css',
})
export class Saved implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly interactionService = inject(InteractionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly savedRecipes = signal<Recipe[]>([]);
  readonly savedIds = signal<string[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal('');

  ngOnInit(): void {
    combineLatest([this.recipeService.getAll(), this.interactionService.watchSavedIds()])
      .pipe(
        map(([recipes, ids]) => {
          const recipeById = new Map<string, Recipe>();
          for (const recipe of recipes) {
            if (recipe.id) {
              recipeById.set(recipe.id, recipe);
            }
          }
          const matched = ids
            .map((id) => recipeById.get(id))
            .filter((recipe): recipe is Recipe => recipe !== undefined);
          return { ids, matched };
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ ids, matched }) => {
          this.savedIds.set(ids);
          this.savedRecipes.set(matched);
          this.isLoading.set(false);
          this.loadError.set('');
        },
        error: (error: unknown) => {
          console.error('saved load failed', error);
          this.isLoading.set(false);
          this.loadError.set('Unable to load saved recipes right now. Please try again shortly.');
        },
      });
  }
}
