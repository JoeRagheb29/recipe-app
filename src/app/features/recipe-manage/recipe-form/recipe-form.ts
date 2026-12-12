import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import {
  catchError,
  combineLatest,
  filter,
  finalize,
  map,
  of,
  switchMap,
  take,
  tap,
  throwError,
} from 'rxjs';
import {
  CATEGORIES,
  Category,
  Cuisine,
  Ingredient,
  Recipe,
  RecipeInput,
  UNITS,
  Unit,
} from '../../../core/models/recipe';
import { User } from '../../../core/models/user';
import { AuthService } from '../../../core/services/auth';
import { CloudinaryService } from '../../../core/services/cloudinary';
import { NotificationService } from '../../../core/services/notification';
import { RecipeService } from '../../../core/services/recipe';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { CuisineDialog, CuisineDialogData } from '../../../shared/components/cuisine-dialog/cuisine-dialog';

interface IngredientControls {
  name: FormControl<string>;
  amount: FormControl<number | null>;
  unit: FormControl<Unit>;
  category: FormControl<Category | null>;
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

function requiredTrimmedValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { required: true };
  }
  return null;
}

function integerValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isInteger(num) ? null : { integer: true };
}

function positiveNumberValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? null : { positive: true };
}

@Component({
  selector: 'app-recipe-form',
  standalone: false,
  styleUrl: './recipe-form.css',
  templateUrl: './recipe-form.html',
})
export class RecipeForm implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly recipeService = inject(RecipeService);
  private readonly cloudinaryService = inject(CloudinaryService);
  private readonly notificationService = inject(NotificationService);

  readonly units = UNITS;
  readonly categories = CATEGORIES;

  readonly recipeId = this.route.snapshot.paramMap.get('id');
  readonly isEditMode = this.recipeId !== null;

  readonly isLoading = signal(this.isEditMode);
  readonly isSaving = signal(false);
  readonly isDeleting = signal(false);
  readonly errorMessage = signal('');
  readonly photoError = signal('');
  readonly photoPreviewUrl = signal<string | null>(null);
  readonly selectedCuisine = signal<Cuisine | ''>('');
  readonly loadedRecipe = signal<Recipe | null>(null);

  private selectedFile: File | null = null;
  private previewObjectUrl: string | null = null;

  readonly recipeForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [requiredTrimmedValidator],
    }),
    description: new FormControl('', { nonNullable: true }),
    cuisine: new FormControl<Cuisine | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    cookingTime: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1), integerValidator],
    }),
    ingredients: new FormArray<FormGroup<IngredientControls>>([this.createIngredientGroup()]),
    steps: new FormArray<FormControl<string>>([this.createStepControl()]),
    nutrition: new FormGroup({
      calories: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
      protein: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
      carbs: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
      fat: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
    }),
  });

  get ingredients(): FormArray<FormGroup<IngredientControls>> {
    return this.recipeForm.controls.ingredients;
  }

  get steps(): FormArray<FormControl<string>> {
    return this.recipeForm.controls.steps;
  }

  ngOnInit(): void {
    if (!this.isEditMode || !this.recipeId) {
      return;
    }

    combineLatest([
      this.recipeService.getById(this.recipeId).pipe(take(1)),
      this.authService.currentUser$.pipe(
        filter((user): user is User => user !== null),
        take(1)
      ),
    ])
      .pipe(
        catchError(() => of([undefined, null] as const)),
        finalize(() => {
          this.isLoading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(([recipe, currentUser]) => {
        if (!recipe || !currentUser || recipe.authorId !== currentUser.uid) {
          void this.router.navigate(['/recipes']);
          return;
        }

        this.populateForm(recipe);
      });
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  openCuisineDialog(): void {
    const dialogRef = this.dialog.open<CuisineDialog, CuisineDialogData, Cuisine | undefined>(
      CuisineDialog,
      {
        width: '400px',
        data: { selected: this.selectedCuisine() },
      }
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((chosen) => {
        if (chosen) {
          this.selectedCuisine.set(chosen);
          this.recipeForm.controls.cuisine.setValue(chosen);
          this.recipeForm.controls.cuisine.markAsTouched();
        }
      });
  }

  addIngredient(): void {
    this.ingredients.push(this.createIngredientGroup());
  }

  removeIngredient(index: number): void {
    if (this.ingredients.length <= 1) {
      return;
    }
    this.ingredients.removeAt(index);
  }

  addStep(): void {
    this.steps.push(this.createStepControl());
  }

  moveStepUp(index: number): void {
    if (index <= 0) {
      return;
    }
    const stepControl = this.steps.at(index);
    this.steps.removeAt(index);
    this.steps.insert(index - 1, stepControl);
  }

  removeStep(index: number): void {
    if (this.steps.length <= 1) {
      return;
    }
    this.steps.removeAt(index);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.photoError.set('Only JPG or PNG images are allowed.');
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      this.photoError.set('Image size must be 5 MB or less.');
      return;
    }

    this.photoError.set('');
    this.selectedFile = file;
    this.revokeObjectUrl();
    this.previewObjectUrl = URL.createObjectURL(file);
    this.photoPreviewUrl.set(this.previewObjectUrl);
  }

  onSubmit(): void {
    if (this.recipeForm.invalid) {
      this.recipeForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const existingImageUrl = this.loadedRecipe()?.imageUrl ?? null;
    const imageUrl$ = this.selectedFile
      ? this.cloudinaryService.upload(this.selectedFile)
      : of(existingImageUrl);

    this.authService.currentUser$
      .pipe(
        take(1),
        switchMap((user) => {
          if (!user) {
            return throwError(() => new Error('You must be logged in to save a recipe.'));
          }
          return imageUrl$.pipe(
            switchMap((imageUrl) => {
              const payload = this.buildPayload(imageUrl);
              if (this.isEditMode && this.recipeId) {
                return this.recipeService
                  .update(this.recipeId, payload)
                  .pipe(map(() => ({ outcome: 'updated' as const, uid: user.uid })));
              }
              return this.recipeService
                .create(payload)
                .pipe(map(() => ({ outcome: 'created' as const, uid: user.uid })));
            })
          );
        }),
        finalize(() => {
          this.isSaving.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ outcome, uid }) => {
          if (outcome === 'updated') {
            this.notificationService.success('Recipe changes saved');
          }
          void this.router.navigate(['/profile', uid]);
        },
        error: () => {
          this.errorMessage.set('Could not save your recipe. Please try again.');
        },
      });
  }

  onDelete(): void {
    const recipe = this.loadedRecipe();
    if (!this.isEditMode || !this.recipeId || !recipe) {
      return;
    }

    const title = recipe.title;
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Delete recipe?',
        message: `${title} will be removed from your profile. This can't be undone.`,
        confirmLabel: 'Delete recipe',
        isDestructive: true,
      },
    });

    dialogRef
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        tap(() => {
          this.isDeleting.set(true);
          this.errorMessage.set('');
        }),
        switchMap(() => this.recipeService.delete(this.recipeId!)),
        finalize(() => {
          this.isDeleting.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.notificationService.success(`${title} was deleted`);
          void this.router.navigate(['/profile', recipe.authorId]);
        },
        error: () => {
          this.errorMessage.set('Could not delete this recipe. Please try again.');
        },
      });
  }

  private createIngredientGroup(ingredient?: Ingredient): FormGroup<IngredientControls> {
    return new FormGroup<IngredientControls>({
      name: new FormControl(ingredient?.name ?? '', {
        nonNullable: true,
        validators: [requiredTrimmedValidator],
      }),
      amount: new FormControl<number | null>(ingredient?.amount ?? null, {
        validators: [Validators.required, positiveNumberValidator],
      }),
      unit: new FormControl<Unit>(ingredient?.unit ?? 'g', { nonNullable: true }),
      category: new FormControl<Category | null>(ingredient?.category ?? null),
    });
  }

  private createStepControl(text = ''): FormControl<string> {
    return new FormControl(text, {
      nonNullable: true,
      validators: [requiredTrimmedValidator],
    });
  }

  private populateForm(recipe: Recipe): void {
    this.loadedRecipe.set(recipe);
    this.selectedCuisine.set(recipe.cuisine);
    this.photoPreviewUrl.set(recipe.imageUrl ?? null);

    this.recipeForm.patchValue({
      title: recipe.title,
      description: recipe.description ?? '',
      cuisine: recipe.cuisine,
      cookingTime: recipe.cookingTime,
      nutrition: {
        calories: recipe.nutrition?.calories ?? null,
        protein: recipe.nutrition?.protein ?? null,
        carbs: recipe.nutrition?.carbs ?? null,
        fat: recipe.nutrition?.fat ?? null,
      },
    });

    this.ingredients.clear();
    if (recipe.ingredients.length > 0) {
      for (const item of recipe.ingredients) {
        this.ingredients.push(this.createIngredientGroup(item));
      }
    } else {
      this.ingredients.push(this.createIngredientGroup());
    }

    this.steps.clear();
    if (recipe.steps.length > 0) {
      for (const step of recipe.steps) {
        this.steps.push(this.createStepControl(step));
      }
    } else {
      this.steps.push(this.createStepControl());
    }
  }

  private buildPayload(imageUrl: string | null): RecipeInput {
    const raw = this.recipeForm.getRawValue();

    return {
      title: raw.title.trim(),
      description: raw.description.trim(),
      cuisine: raw.cuisine as Cuisine,
      cookingTime: Number(raw.cookingTime),
      imageUrl,
      ingredients: raw.ingredients.map((item) => ({
        name: item.name.trim(),
        amount: Number(item.amount),
        unit: item.unit,
        category: item.category ?? null,
      })),
      steps: raw.steps.map((step) => step.trim()),
      nutrition: {
        calories: this.toNullableNumber(raw.nutrition.calories),
        protein: this.toNullableNumber(raw.nutrition.protein),
        carbs: this.toNullableNumber(raw.nutrition.carbs),
        fat: this.toNullableNumber(raw.nutrition.fat),
      },
    };
  }

  private toNullableNumber(value: number | string | null | undefined): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private revokeObjectUrl(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}
