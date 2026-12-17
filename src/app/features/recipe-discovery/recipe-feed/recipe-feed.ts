import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { Recipe } from '../../../core/models/recipe';
import { AuthService } from '../../../core/services/auth';
import { RecipeService } from '../../../core/services/recipe';

@Component({
  selector: 'app-recipe-feed',
  standalone: false,
  styleUrl: './recipe-feed.css',
  templateUrl: './recipe-feed.html',
})
export class RecipeFeed implements OnInit, OnDestroy {
  pageSize = 3;

  isLoggedIn = false;
  recipes: Recipe[] = [];
  isLoading = true;
  loadError = '';
  currentPage = 1;

  private subscriptions = new Subscription();

  constructor(
    private recipeService: RecipeService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.recipes.length / this.pageSize));
  }

  get activePage(): number {
    return Math.min(this.currentPage, this.totalPages);
  }

  get pagedRecipes(): Recipe[] {
    const start = (this.activePage - 1) * this.pageSize;
    return this.recipes.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.isLoggedIn$.subscribe((loggedIn) => {
        this.isLoggedIn = loggedIn;
        this.cdr.markForCheck();
      })
    );

    this.subscriptions.add(
      this.recipeService.getAll().subscribe({
        next: (list) => {
          this.recipes = list;
          this.isLoading = false;
          this.loadError = '';
          this.cdr.markForCheck();
        },
        error: () => {
          this.isLoading = false;
          this.loadError = 'Unable to load recipes right now. Please try again shortly.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  goToPage(page: number): void {
    this.currentPage = Math.max(1, Math.min(page, this.totalPages));
  }
}
