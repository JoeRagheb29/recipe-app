import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { map, take } from 'rxjs';
import { Cuisine, Recipe } from '../../../core/models/recipe';
import { RecipeService } from '../../../core/services/recipe';
import {
  CuisineDialog,
  CuisineDialogData,
} from '../../../shared/components/cuisine-dialog/cuisine-dialog';

@Component({
  selector: 'app-search',
  standalone: false,
  templateUrl: './search.html',
  styleUrl: './search.css',
})
export class Search implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly filterForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    cuisine: new FormControl<Cuisine | ''>('', { nonNullable: true }),
    ingredient: new FormControl('', { nonNullable: true }),
    maxCookingTime: new FormControl<number | null>(null, { validators: [Validators.min(1)] }),
  });

  readonly filters = toSignal(
    this.filterForm.valueChanges.pipe(map(() => this.filterForm.getRawValue())),
    { initialValue: this.filterForm.getRawValue() }
  );

  readonly hasActiveFilters = computed(() => {
    const f = this.filters();
    return Boolean(
      f.name.trim() ||
        f.cuisine ||
        f.ingredient.trim() ||
        (f.maxCookingTime !== null && f.maxCookingTime > 0)
    );
  });

  readonly recipes = signal<Recipe[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal('');

  ngOnInit(): void {
    this.recipeService
      .getAll()
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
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

  openCuisineDialog(): void {
    const dialogRef = this.dialog.open<CuisineDialog, CuisineDialogData, Cuisine | undefined>(
      CuisineDialog,
      {
        width: '400px',
        data: { selected: this.filterForm.controls.cuisine.value },
      }
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((chosen) => {
        if (chosen) {
          this.filterForm.controls.cuisine.setValue(chosen);
        }
      });
  }

  clearCuisine(): void {
    this.filterForm.controls.cuisine.setValue('');
  }

  clearFilters(): void {
    this.filterForm.reset({
      name: '',
      cuisine: '',
      ingredient: '',
      maxCookingTime: null,
    });
  }
}
