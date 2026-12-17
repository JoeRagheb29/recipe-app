import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, take } from 'rxjs';
import { MealPlanEntry } from '../../../core/models/meal-plan';
import { CATEGORIES, Category, Recipe, Unit } from '../../../core/models/recipe';
import { MealPlanService } from '../../../core/services/meal-plan';
import { RecipeService } from '../../../core/services/recipe';

interface ShoppingItem {
  key: string;
  name: string;
  amount: number;
  unit: Unit;
  category: Category;
}

interface ShoppingGroup {
  category: Category;
  items: ShoppingItem[];
}

@Component({
  selector: 'app-shopping-list',
  standalone: false,
  templateUrl: './shopping-list.html',
  styleUrl: './shopping-list.css',
})
export class ShoppingList implements OnInit, OnDestroy {
  weekRange: string;
  groups: ShoppingGroup[] = [];
  checkedKeys: string[] = [];
  isLoading = true;
  loadError = '';

  private allRecipes: Recipe[] = [];
  private planEntries: MealPlanEntry[] = [];
  private recipesLoaded = false;
  private entriesLoaded = false;
  private subscriptions = new Subscription();

  constructor(
    private mealPlanService: MealPlanService,
    private recipeService: RecipeService,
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
            this.rebuildList();
          },
          error: () => {
            this.isLoading = false;
            this.loadError = 'Unable to load your shopping list right now. Please try again.';
            this.cdr.markForCheck();
          },
        })
    );

    this.subscriptions.add(
      this.mealPlanService.watchCurrentWeek().subscribe({
        next: (entries) => {
          this.planEntries = entries;
          this.entriesLoaded = true;
          this.rebuildList();
        },
        error: () => {
          this.isLoading = false;
          this.loadError = 'Unable to load your shopping list right now. Please try again.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  isChecked(key: string): boolean {
    return this.checkedKeys.includes(key);
  }

  toggleItem(key: string): void {
    if (this.checkedKeys.includes(key)) {
      this.checkedKeys = this.checkedKeys.filter((item) => item !== key);
    } else {
      this.checkedKeys = [...this.checkedKeys, key];
    }
  }

  private rebuildList(): void {
    if (!this.recipesLoaded || !this.entriesLoaded) {
      return;
    }

    this.groups = this.buildGroups(this.allRecipes, this.planEntries);
    this.isLoading = false;
    this.loadError = '';
    this.cdr.markForCheck();
  }

  private buildGroups(recipes: Recipe[], entries: { recipeId: string }[]): ShoppingGroup[] {
    const itemsByKey: Record<string, ShoppingItem> = {};

    for (const entry of entries) {
      const recipe = recipes.find((item) => item.id === entry.recipeId);
      if (!recipe) {
        continue;
      }

      for (const ingredient of recipe.ingredients) {
        const trimmedName = ingredient.name.trim();
        if (!trimmedName) {
          continue;
        }

        const key = `${trimmedName.toLowerCase()}__${ingredient.unit}`;
        const existing = itemsByKey[key];
        const amount = Number(ingredient.amount) || 0;

        if (existing) {
          existing.amount = Math.round((existing.amount + amount) * 1000) / 1000;
        } else {
          itemsByKey[key] = {
            key,
            name: trimmedName,
            amount: Math.round(amount * 1000) / 1000,
            unit: ingredient.unit,
            category: ingredient.category ?? 'Pantry',
          };
        }
      }
    }

    const allItems = Object.values(itemsByKey);
    const result: ShoppingGroup[] = [];

    for (const category of CATEGORIES) {
      const categoryItems = allItems
        .filter((item) => item.category === category)
        .sort((a, b) => a.name.localeCompare(b.name));

      if (categoryItems.length > 0) {
        result.push({ category, items: categoryItems });
      }
    }

    return result;
  }
}
