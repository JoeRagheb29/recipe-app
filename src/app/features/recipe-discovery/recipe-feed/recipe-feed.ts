import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Recipe } from '../../../core/models/recipe';
import { AuthService } from '../../../core/services/auth';
import { RecipeService } from '../../../core/services/recipe';

@Component({
  selector: 'app-recipe-feed',
  standalone: false,
  styleUrl: './recipe-feed.css',
  templateUrl: './recipe-feed.html',
})
export class RecipeFeed implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSize = 3;

  readonly isLoggedIn = toSignal(this.authService.isLoggedIn$, { initialValue: false });
  readonly recipes = signal<Recipe[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly currentPage = signal(1);

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.recipes().length / this.pageSize))
  );

  readonly activePage = computed(() => Math.min(this.currentPage(), this.totalPages()));

  readonly pagedRecipes = computed(() => {
    const start = (this.activePage() - 1) * this.pageSize;
    return this.recipes().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1)
  );

  ngOnInit(): void {
    this.recipeService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.recipes.set(list);
          this.isLoading.set(false);
          this.loadError.set('');
        },
        error: () => {
          this.isLoading.set(false);
          this.loadError.set('Unable to load recipes right now. Please try again shortly.');
        },
      });
  }

  goToPage(page: number): void {
    const clamped = Math.max(1, Math.min(page, this.totalPages()));
    this.currentPage.set(clamped);
  }
}
