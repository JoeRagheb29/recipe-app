import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Subscription, take } from 'rxjs';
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
export class Search implements OnInit, OnDestroy {
  filterForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    cuisine: new FormControl<Cuisine | ''>('', { nonNullable: true }),
    ingredient: new FormControl('', { nonNullable: true }),
    maxCookingTime: new FormControl<number | null>(null, { validators: [Validators.min(1)] }),
  });

  recipes: Recipe[] = [];
  isLoading = true;
  loadError = '';

  private subscriptions = new Subscription();

  constructor(
    private recipeService: RecipeService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {}

  get filters() {
    return this.filterForm.getRawValue();
  }

  get hasActiveFilters(): boolean {
    const f = this.filters;
    return Boolean(
      f.name.trim() ||
        f.cuisine ||
        f.ingredient.trim() ||
        (f.maxCookingTime !== null && f.maxCookingTime > 0)
    );
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.recipeService
        .getAll()
        .pipe(take(1))
        .subscribe({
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

  openCuisineDialog(): void {
    const dialogRef = this.dialog.open<CuisineDialog, CuisineDialogData, Cuisine | undefined>(
      CuisineDialog,
      {
        width: '400px',
        data: { selected: this.filterForm.controls.cuisine.value },
      }
    );

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((chosen) => {
        if (chosen) {
          this.filterForm.controls.cuisine.setValue(chosen);
          this.cdr.markForCheck();
        }
      })
    );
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
