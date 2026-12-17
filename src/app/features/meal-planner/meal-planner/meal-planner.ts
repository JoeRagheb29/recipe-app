import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Subscription, take } from 'rxjs';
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
import {
  PickRecipeDialog,
  PickRecipeDialogData,
} from '../pick-recipe-dialog/pick-recipe-dialog';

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
export class MealPlanner implements OnInit, OnDestroy {
  mealDays = MEAL_DAYS;
  mealTypes = MEAL_TYPES;
  weekRange: string;

  slots: Record<string, PlannedSlot> = {};
  isLoading = true;
  loadError = '';
  removingKey: string | null = null;

  private allRecipes: Recipe[] = [];
  private planEntries: MealPlanEntry[] = [];
  private recipesLoaded = false;
  private entriesLoaded = false;
  private subscriptions = new Subscription();

  constructor(
    private mealPlanService: MealPlanService,
    private recipeService: RecipeService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {
    this.weekRange = this.mealPlanService.getWeekRangeLabel();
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
            this.rebuildSlots();
          },
          error: () => {
            this.isLoading = false;
            this.loadError = 'Unable to load your meal planner right now. Please try again.';
            this.cdr.markForCheck();
          },
        })
    );

    this.subscriptions.add(
      this.mealPlanService.watchCurrentWeek().subscribe({
        next: (entries) => {
          this.planEntries = entries;
          this.entriesLoaded = true;
          this.rebuildSlots();
        },
        error: () => {
          this.isLoading = false;
          this.loadError = 'Unable to load your meal planner right now. Please try again.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  getSlot(day: MealDay, meal: MealType): PlannedSlot | undefined {
    return this.slots[`${day}_${meal}`];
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
    if (this.removingKey === key) {
      return;
    }

    this.removingKey = key;
    this.subscriptions.add(
      this.mealPlanService.removeSlot(day, meal).subscribe({
        next: () => {
          if (this.removingKey === key) {
            this.removingKey = null;
          }
          this.cdr.markForCheck();
        },
        error: () => {
          if (this.removingKey === key) {
            this.removingKey = null;
          }
          this.loadError = 'Could not remove that meal slot. Please try again.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  private rebuildSlots(): void {
    if (!this.recipesLoaded || !this.entriesLoaded) {
      return;
    }

    const resolved: Record<string, PlannedSlot> = {};
    for (const entry of this.planEntries) {
      const recipe = this.allRecipes.find((item) => item.id === entry.recipeId);
      if (recipe) {
        resolved[`${entry.day}_${entry.meal}`] = { entry, recipe };
      }
    }

    this.slots = resolved;
    this.isLoading = false;
    this.loadError = '';
    this.cdr.markForCheck();
  }
}
