import { ChangeDetectorRef, Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatChipListboxChange } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subscription, take } from 'rxjs';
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
export class PickRecipeDialog implements OnInit, OnDestroy {
  searchControl = new FormControl('', { nonNullable: true });

  source: RecipeSource = 'saved';
  allRecipes: Recipe[] = [];
  savedIds: string[] = [];
  isLoading = true;
  isSaving = false;
  errorMessage = '';

  private recipesLoaded = false;
  private savedIdsLoaded = false;
  private subscriptions = new Subscription();

  constructor(
    public dialogRef: MatDialogRef<PickRecipeDialog, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: PickRecipeDialogData,
    private recipeService: RecipeService,
    private interactionService: InteractionService,
    private mealPlanService: MealPlanService,
    private cdr: ChangeDetectorRef
  ) {}

  get searchQuery(): string {
    return this.searchControl.value;
  }

  get savedRecipes(): Recipe[] {
    const matched: Recipe[] = [];
    for (const id of this.savedIds) {
      const recipe = this.allRecipes.find((item) => item.id === id);
      if (recipe) {
        matched.push(recipe);
      }
    }
    return matched;
  }

  get filteredRecipes(): Recipe[] {
    const list = this.source === 'saved' ? this.savedRecipes : this.allRecipes;
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return list;
    }
    return list.filter((recipe) => recipe.title.toLowerCase().includes(query));
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.recipeService
        .getAll()
        .pipe(take(1))
        .subscribe({
          next: (recipes) => {
            this.allRecipes = recipes;
            this.recipesLoaded = true;
            this.finishLoadingIfReady();
          },
          error: () => {
            this.isLoading = false;
            this.errorMessage = 'Unable to load recipes right now.';
            this.cdr.markForCheck();
          },
        })
    );

    this.subscriptions.add(
      this.interactionService.watchSavedIds().subscribe({
        next: (ids) => {
          this.savedIds = ids;
          this.savedIdsLoaded = true;
          this.finishLoadingIfReady();
        },
        error: () => {
          this.isLoading = false;
          this.errorMessage = 'Unable to load recipes right now.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  onSourceChange(event: MatChipListboxChange): void {
    const value = event.value as RecipeSource | undefined;
    if (value === 'saved' || value === 'feed') {
      this.source = value;
      return;
    }
    event.source.writeValue(this.source);
  }

  selectRecipe(recipe: Recipe): void {
    if (!recipe.id || this.isSaving) {
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';

    this.subscriptions.add(
      this.mealPlanService.setSlot(this.data.day, this.data.meal, recipe.id).subscribe({
        next: () => {
          this.isSaving = false;
          this.dialogRef.close(true);
        },
        error: () => {
          this.isSaving = false;
          this.errorMessage = 'Could not save this meal slot. Please try again.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  private finishLoadingIfReady(): void {
    if (this.recipesLoaded && this.savedIdsLoaded) {
      this.isLoading = false;
      this.errorMessage = '';
    }
    this.cdr.markForCheck();
  }
}
