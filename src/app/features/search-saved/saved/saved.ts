import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { Recipe } from '../../../core/models/recipe';
import { InteractionService } from '../../../core/services/interaction';
import { RecipeService } from '../../../core/services/recipe';

@Component({
  selector: 'app-saved',
  standalone: false,
  templateUrl: './saved.html',
  styleUrl: './saved.css',
})
export class Saved implements OnInit, OnDestroy {
  savedRecipes: Recipe[] = [];
  savedIds: string[] = [];
  isLoading = true;
  loadError = '';

  private allRecipes: Recipe[] = [];
  private recipesLoaded = false;
  private savedIdsLoaded = false;
  private subscriptions = new Subscription();

  constructor(
    private recipeService: RecipeService,
    private interactionService: InteractionService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.recipeService.getAll().subscribe({
        next: (recipes) => {
          this.allRecipes = recipes;
          this.recipesLoaded = true;
          this.updateSavedRecipes();
        },
        error: (error) => {
          console.error('saved load failed', error);
          this.isLoading = false;
          this.loadError = 'Unable to load saved recipes right now. Please try again shortly.';
          this.cdr.markForCheck();
        },
      })
    );

    this.subscriptions.add(
      this.interactionService.watchSavedIds().subscribe({
        next: (ids) => {
          this.savedIds = ids;
          this.savedIdsLoaded = true;
          this.updateSavedRecipes();
        },
        error: (error) => {
          console.error('saved load failed', error);
          this.isLoading = false;
          this.loadError = 'Unable to load saved recipes right now. Please try again shortly.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private updateSavedRecipes(): void {
    if (!this.recipesLoaded || !this.savedIdsLoaded) {
      return;
    }

    const matched: Recipe[] = [];
    for (const id of this.savedIds) {
      const recipe = this.allRecipes.find((item) => item.id === id);
      if (recipe) {
        matched.push(recipe);
      }
    }

    this.savedRecipes = matched;
    this.isLoading = false;
    this.loadError = '';
    this.cdr.markForCheck();
  }
}
