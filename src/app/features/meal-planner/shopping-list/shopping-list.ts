import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, map, take } from 'rxjs';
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
export class ShoppingList implements OnInit {
  private readonly mealPlanService = inject(MealPlanService);
  private readonly recipeService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);

  readonly weekRange = this.mealPlanService.getWeekRangeLabel();
  readonly groups = signal<ShoppingGroup[]>([]);
  readonly checkedKeys = signal<Set<string>>(new Set());
  readonly isLoading = signal(true);
  readonly loadError = signal('');

  ngOnInit(): void {
    combineLatest([
      this.recipeService.getAll().pipe(take(1)),
      this.mealPlanService.watchCurrentWeek(),
    ])
      .pipe(
        map(([recipes, entries]) => this.buildGroups(recipes, entries)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (builtGroups) => {
          this.groups.set(builtGroups);
          this.isLoading.set(false);
          this.loadError.set('');
        },
        error: () => {
          this.isLoading.set(false);
          this.loadError.set('Unable to load your shopping list right now. Please try again.');
        },
      });
  }

  isChecked(key: string): boolean {
    return this.checkedKeys().has(key);
  }

  toggleItem(key: string): void {
    const next = new Set(this.checkedKeys());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.checkedKeys.set(next);
  }

  private buildGroups(recipes: Recipe[], entries: { recipeId: string }[]): ShoppingGroup[] {
    const recipeById = new Map<string, Recipe>();
    for (const recipe of recipes) {
      if (recipe.id) {
        recipeById.set(recipe.id, recipe);
      }
    }

    const aggregated = new Map<string, ShoppingItem>();

    for (const entry of entries) {
      const recipe = recipeById.get(entry.recipeId);
      if (!recipe) {
        continue;
      }

      for (const ingredient of recipe.ingredients) {
        const trimmedName = ingredient.name.trim();
        if (!trimmedName) {
          continue;
        }

        const key = `${trimmedName.toLowerCase()}__${ingredient.unit}`;
        const existing = aggregated.get(key);
        const amount = Number(ingredient.amount) || 0;

        if (existing) {
          existing.amount = Math.round((existing.amount + amount) * 1000) / 1000;
        } else {
          aggregated.set(key, {
            key,
            name: trimmedName,
            amount: Math.round(amount * 1000) / 1000,
            unit: ingredient.unit,
            category: ingredient.category ?? 'Pantry',
          });
        }
      }
    }

    const itemsByCategory = new Map<Category, ShoppingItem[]>();
    for (const category of CATEGORIES) {
      itemsByCategory.set(category, []);
    }

    for (const item of aggregated.values()) {
      const bucket = itemsByCategory.get(item.category);
      if (bucket) {
        bucket.push(item);
      }
    }

    return CATEGORIES.map((category) => ({
      category,
      items: (itemsByCategory.get(category) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
    })).filter((group) => group.items.length > 0);
  }
}
