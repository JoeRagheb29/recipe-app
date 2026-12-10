import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatChipListboxChange } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { combineLatest, finalize, take } from 'rxjs';
import { MealDay, MealType } from '../../../core/models/meal-plan';
import { Recipe } from '../../../core/models/recipe';
import { InteractionService } from '../../../core/services/interaction';
import { MealPlanService } from '../../../core/services/meal-plan';
import { RecipeService } from '../../../core/services/recipe';

export interface PickRecipeDialogData {
  day: MealDay;
  dayLabel: string;
  meal: MealType;
  mealLabel: string;
}

type RecipeSource = 'saved' | 'feed';

@Component({
  selector: 'app-pick-recipe-dialog',
  standalone: false,
  templateUrl: './pick-recipe-dialog.html',
  styleUrl: './pick-recipe-dialog.css',
})
export class PickRecipeDialog implements OnInit {
  readonly dialogRef = inject<MatDialogRef<PickRecipeDialog, boolean>>(MatDialogRef);
  readonly data = inject<PickRecipeDialogData>(MAT_DIALOG_DATA);
  private readonly recipeService = inject(RecipeService);
  private readonly interactionService = inject(InteractionService);
  private readonly mealPlanService = inject(MealPlanService);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly searchQuery = toSignal(this.searchControl.valueChanges, { initialValue: '' });

  readonly source = signal<RecipeSource>('saved');
  readonly allRecipes = signal<Recipe[]>([]);
  readonly savedIds = signal<string[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  readonly savedRecipes = computed(() => {
    const recipeById = new Map<string, Recipe>();
    for (const recipe of this.allRecipes()) {
      if (recipe.id) {
        recipeById.set(recipe.id, recipe);
      }
    }
    return this.savedIds()
      .map((id) => recipeById.get(id))
      .filter((recipe): recipe is Recipe => recipe !== undefined);
  });

  readonly filteredRecipes = computed(() => {
    const list = this.source() === 'saved' ? this.savedRecipes() : this.allRecipes();
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return list;
    }
    return list.filter((recipe) => recipe.title.toLowerCase().includes(query));
  });

  ngOnInit(): void {
    combineLatest([
      this.recipeService.getAll().pipe(take(1)),
      this.interactionService.watchSavedIds(),
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([recipes, ids]) => {
          this.allRecipes.set(recipes);
          this.savedIds.set(ids);
          this.isLoading.set(false);
          this.errorMessage.set('');
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('Unable to load recipes right now.');
        },
      });
  }

  onSourceChange(event: MatChipListboxChange): void {
    const value = event.value as RecipeSource | undefined;
    if (value === 'saved' || value === 'feed') {
      this.source.set(value);
      return;
    }
    event.source.writeValue(this.source());
  }

  selectRecipe(recipe: Recipe): void {
    if (!recipe.id || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.mealPlanService
      .setSlot(this.data.day, this.data.meal, recipe.id)
      .pipe(
        finalize(() => {
          this.isSaving.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
        },
        error: () => {
          this.errorMessage.set('Could not save this meal slot. Please try again.');
        },
      });
  }
}
