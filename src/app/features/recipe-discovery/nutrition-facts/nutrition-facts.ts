import { Component, computed, input } from '@angular/core';
import { Nutrition } from '../../../core/models/recipe';

interface NutritionTile {
  label: string;
  value: number;
  unit: string;
}

@Component({
  selector: 'app-nutrition-facts',
  standalone: false,
  templateUrl: './nutrition-facts.html',
  styleUrl: './nutrition-facts.css',
})
export class NutritionFacts {
  readonly nutrition = input<Nutrition | null | undefined>(null);

  readonly tiles = computed<NutritionTile[]>(() => {
    const n = this.nutrition();
    if (!n) {
      return [];
    }

    const items: NutritionTile[] = [];
    if (n.calories !== null && n.calories !== undefined) {
      items.push({ label: 'Calories', value: n.calories, unit: 'kcal' });
    }
    if (n.protein !== null && n.protein !== undefined) {
      items.push({ label: 'Protein', value: n.protein, unit: 'g' });
    }
    if (n.carbs !== null && n.carbs !== undefined) {
      items.push({ label: 'Carbs', value: n.carbs, unit: 'g' });
    }
    if (n.fat !== null && n.fat !== undefined) {
      items.push({ label: 'Fat', value: n.fat, unit: 'g' });
    }
    return items;
  });
}
