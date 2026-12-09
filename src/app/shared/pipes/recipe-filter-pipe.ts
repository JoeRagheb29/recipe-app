import { Pipe, PipeTransform } from '@angular/core';
import { Cuisine, Recipe } from '../../core/models/recipe';

@Pipe({
  name: 'recipeFilter',
  standalone: false,
})
export class RecipeFilterPipe implements PipeTransform {
  /** Filters recipes by title text, cuisine, ingredient names, and max cooking time in minutes. */
  transform(
    recipes: Recipe[] | null | undefined,
    nameText = '',
    cuisine: Cuisine | '' | null = '',
    ingredientText = '',
    maxCookingTime: number | null | undefined = null
  ): Recipe[] {
    if (!recipes || recipes.length === 0) {
      return [];
    }

    const normalizedName = nameText.trim().toLowerCase();
    const selectedCuisine = (cuisine ?? '').trim();
    const ingredientTerms = ingredientText
      .split(',')
      .map((term) => term.trim().toLowerCase())
      .filter((term) => term.length > 0);
    const parsedMaxTime =
      maxCookingTime !== null && maxCookingTime !== undefined ? Number(maxCookingTime) : NaN;
    const hasMaxTime = Number.isFinite(parsedMaxTime) && parsedMaxTime > 0;

    if (!normalizedName && !selectedCuisine && ingredientTerms.length === 0 && !hasMaxTime) {
      return recipes;
    }

    return recipes.filter((recipe) => {
      if (normalizedName && !recipe.title.toLowerCase().includes(normalizedName)) {
        return false;
      }

      if (selectedCuisine && recipe.cuisine !== selectedCuisine) {
        return false;
      }

      if (ingredientTerms.length > 0) {
        const matchesAllTerms = ingredientTerms.every((term) =>
          recipe.ingredients.some((ingredient) => ingredient.name.toLowerCase().includes(term))
        );
        if (!matchesAllTerms) {
          return false;
        }
      }

      if (hasMaxTime && recipe.cookingTime > parsedMaxTime) {
        return false;
      }

      return true;
    });
  }
}
