import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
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
import { Subscription, filter, firstValueFrom } from 'rxjs';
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
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog';
import {
  CuisineDialog,
  CuisineDialogData,
} from '../../../shared/components/cuisine-dialog/cuisine-dialog';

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
  units = UNITS;
  categories = CATEGORIES;

  recipeId: string | null;
  isEditMode: boolean;

  isLoading: boolean;
  isSaving = false;
  isDeleting = false;
  errorMessage = '';
  photoError = '';
  photoPreviewUrl: string | null = null;
  selectedCuisine: Cuisine | '' = '';
  loadedRecipe: Recipe | null = null;

  private selectedFile: File | null = null;
  private previewObjectUrl: string | null = null;
  private subscriptions = new Subscription();

  recipeForm = new FormGroup({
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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private authService: AuthService,
    private recipeService: RecipeService,
    private cloudinaryService: CloudinaryService,
    private notificationService: NotificationService,
    private cdr: ChangeDetectorRef
  ) {
    this.recipeId = this.route.snapshot.paramMap.get('id');
    this.isEditMode = this.recipeId !== null;
    this.isLoading = this.isEditMode;
  }

  get ingredients(): FormArray<FormGroup<IngredientControls>> {
    return this.recipeForm.controls.ingredients;
  }

  get steps(): FormArray<FormControl<string>> {
    return this.recipeForm.controls.steps;
  }

  ngOnInit(): void {
    if (this.isEditMode && this.recipeId) {
      this.loadRecipeForEdit(this.recipeId);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.revokeObjectUrl();
  }

  openCuisineDialog(): void {
    const dialogRef = this.dialog.open<CuisineDialog, CuisineDialogData, Cuisine | undefined>(
      CuisineDialog,
      {
        width: '400px',
        data: { selected: this.selectedCuisine },
      }
    );

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((chosen) => {
        if (chosen) {
          this.selectedCuisine = chosen;
          this.recipeForm.controls.cuisine.setValue(chosen);
          this.recipeForm.controls.cuisine.markAsTouched();
          this.cdr.markForCheck();
        }
      })
    );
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
      this.photoError = 'Only JPG or PNG images are allowed.';
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      this.photoError = 'Image size must be 5 MB or less.';
      return;
    }

    this.photoError = '';
    this.selectedFile = file;
    this.revokeObjectUrl();
    this.previewObjectUrl = URL.createObjectURL(file);
    this.photoPreviewUrl = this.previewObjectUrl;
  }

  onSubmit(): void {
    if (this.recipeForm.invalid) {
      this.recipeForm.markAllAsTouched();
      return;
    }

    this.saveRecipe();
  }

  onDelete(): void {
    if (!this.isEditMode || !this.recipeId || !this.loadedRecipe) {
      return;
    }

    const recipe = this.loadedRecipe;
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Delete recipe?',
        message: `${recipe.title} will be removed from your profile. This can't be undone.`,
        confirmLabel: 'Delete recipe',
        isDestructive: true,
      },
    });

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((confirmed) => {
        if (!confirmed || !this.recipeId) {
          return;
        }

        this.isDeleting = true;
        this.errorMessage = '';
        this.cdr.markForCheck();

        this.subscriptions.add(
          this.recipeService.delete(this.recipeId).subscribe({
            next: () => {
              this.isDeleting = false;
              this.notificationService.success(`${recipe.title} was deleted`);
              this.router.navigate(['/profile', recipe.authorId]);
            },
            error: () => {
              this.isDeleting = false;
              this.errorMessage = 'Could not delete this recipe. Please try again.';
              this.cdr.markForCheck();
            },
          })
        );
      })
    );
  }

  private async loadRecipeForEdit(recipeId: string): Promise<void> {
    try {
      const currentUser = await firstValueFrom(
        this.authService.currentUser$.pipe(filter((user): user is User => user !== null))
      );
      const recipe = await firstValueFrom(this.recipeService.getById(recipeId));

      if (!recipe || recipe.authorId !== currentUser.uid) {
        this.router.navigate(['/recipes']);
        return;
      }

      this.populateForm(recipe);
    } catch {
      this.router.navigate(['/recipes']);
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  private async saveRecipe(): Promise<void> {
    this.isSaving = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    try {
      const user = await firstValueFrom(this.authService.currentUser$);
      if (!user) {
        throw new Error('You must be logged in to save a recipe.');
      }

      let imageUrl = this.loadedRecipe?.imageUrl ?? null;
      if (this.selectedFile) {
        imageUrl = await firstValueFrom(this.cloudinaryService.upload(this.selectedFile));
      }

      const payload = this.buildPayload(imageUrl);

      if (this.isEditMode && this.recipeId) {
        await firstValueFrom(this.recipeService.update(this.recipeId, payload));
        this.notificationService.success('Recipe changes saved');
      } else {
        await firstValueFrom(this.recipeService.create(payload));
      }

      this.router.navigate(['/profile', user.uid]);
    } catch {
      this.errorMessage = 'Could not save your recipe. Please try again.';
    } finally {
      this.isSaving = false;
      this.cdr.markForCheck();
    }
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
    this.loadedRecipe = recipe;
    this.selectedCuisine = recipe.cuisine;
    this.photoPreviewUrl = recipe.imageUrl ?? null;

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
