import { Component, input } from '@angular/core';
import { Ingredient } from '../../../core/models/recipe';

@Component({
  selector: 'app-ingredients-list',
  standalone: false,
  templateUrl: './ingredients-list.html',
  styleUrl: './ingredients-list.css',
})
export class IngredientsList {
  readonly ingredients = input<Ingredient[]>([]);
}
