import { Component, Input } from '@angular/core';
import { Recipe } from '../../../core/models/recipe';

@Component({
  selector: 'app-recipe-card',
  standalone: false,
  styleUrl: './recipe-card.css',
  templateUrl: './recipe-card.html',
})
export class RecipeCard {
  @Input({ required: true }) recipe!: Recipe;
}
