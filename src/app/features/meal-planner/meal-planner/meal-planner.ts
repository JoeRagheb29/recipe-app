import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { combineLatest, finalize, map, take } from 'rxjs';
import {
  MEAL_DAYS,
  MEAL_TYPES,
  MealDay,
  MealDayOption,
  MealPlanEntry,
  MealType,
  MealTypeOption,
} from '../../../core/models/meal-plan';
import { Recipe } from '../../../core/models/recipe';
import { MealPlanService } from '../../../core/services/meal-plan';
import { RecipeService } from '../../../core/services/recipe';
import { PickRecipeDialog, PickRecipeDialogData } from '../pick-recipe-dialog/pick-recipe-dialog';

interface PlannedSlot {
  entry: MealPlanEntry;
  recipe: Recipe;
}

@Component({
  selector: 'app-meal-planner',
  standalone: false,
  templateUrl: './meal-planner.html',
  styleUrl: './meal-planner.css',
})
export class MealPlanner implements OnInit {
  private readonly mealPlanService = inject(MealPlanService);
  private readonly recipeService = inject(RecipeService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly mealDays = MEAL_DAYS;
  readonly mealTypes = MEAL_TYPES;
  readonly weekRange = this.mealPlanService.getWeekRangeLabel();

  readonly slots = signal<Map<string, PlannedSlot>>(new Map());
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly removingKey = signal<string | null>(null);

  ngOnInit(): void {
    combineLatest([
      this.recipeService.getAll().pipe(take(1)),
      this.mealPlanService.watchCurrentWeek(),
    ])
      .pipe(
        map(([recipes, entries]) => {
          const recipeById = new Map<string, Recipe>();
          for (const recipe of recipes) {
            if (recipe.id) {
              recipeById.set(recipe.id, recipe);
            }
          }

          const resolved = new Map<string, PlannedSlot>();
          for (const entry of entries) {
            const recipe = recipeById.get(entry.recipeId);
            if (recipe) {
              resolved.set(`${entry.day}_${entry.meal}`, { entry, recipe });
            }
          }
          return resolved;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (resolved) => {
          this.slots.set(resolved);
          this.isLoading.set(false);
          this.loadError.set('');
        },
        error: () => {
          this.isLoading.set(false);
          this.loadError.set('Unable to load your meal planner right now. Please try again.');
        },
      });
  }

  getSlot(day: MealDay, meal: MealType): PlannedSlot | undefined {
    return this.slots().get(`${day}_${meal}`);
  }

  openPickDialog(day: MealDayOption, meal: MealTypeOption): void {
    this.dialog.open<PickRecipeDialog, PickRecipeDialogData, boolean | undefined>(
      PickRecipeDialog,
      {
        width: '520px',
        maxWidth: '95vw',
        data: {
          day: day.value,
          dayLabel: day.label,
          meal: meal.value,
          mealLabel: meal.label,
        },
      }
    );
  }

  removeSlot(day: MealDay, meal: MealType): void {
    const key = `${day}_${meal}`;
    if (this.removingKey() === key) {
      return;
    }

    this.removingKey.set(key);
    this.mealPlanService
      .removeSlot(day, meal)
      .pipe(
        finalize(() => {
          if (this.removingKey() === key) {
            this.removingKey.set(null);
          }
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        error: () => {
          this.loadError.set('Could not remove that meal slot. Please try again.');
        },
      });
  }
}
