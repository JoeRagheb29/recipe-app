import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { MEAL_DAYS, MEAL_TYPES, MealDay, MealType } from '../../../core/models/meal-plan';
import { MealPlanService } from '../../../core/services/meal-plan';

export interface AddToPlanDialogData {
  recipeId: string;
}

@Component({
  selector: 'app-add-to-plan-dialog',
  standalone: false,
  templateUrl: './add-to-plan-dialog.html',
  styleUrl: './add-to-plan-dialog.css',
})
export class AddToPlanDialog implements OnInit {
  readonly dialogRef = inject<MatDialogRef<AddToPlanDialog, boolean>>(MatDialogRef);
  readonly data = inject<AddToPlanDialogData>(MAT_DIALOG_DATA);
  private readonly mealPlanService = inject(MealPlanService);
  private readonly destroyRef = inject(DestroyRef);

  readonly mealDays = MEAL_DAYS;
  readonly mealTypes = MEAL_TYPES;
  readonly weekRange = this.mealPlanService.getWeekRangeLabel();

  readonly takenSlotKeys = signal<Set<string>>(new Set());
  readonly selectedSlot = signal<{ day: MealDay; meal: MealType } | null>(null);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.mealPlanService
      .watchCurrentWeek()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (entries) => {
          const taken = new Set(entries.map((entry) => `${entry.day}_${entry.meal}`));
          this.takenSlotKeys.set(taken);
          const current = this.selectedSlot();
          if (current && taken.has(`${current.day}_${current.meal}`)) {
            this.selectedSlot.set(null);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('Unable to load your current week plan.');
        },
      });
  }

  isSlotTaken(day: MealDay, meal: MealType): boolean {
    return this.takenSlotKeys().has(`${day}_${meal}`);
  }

  isSlotSelected(day: MealDay, meal: MealType): boolean {
    const selected = this.selectedSlot();
    return selected !== null && selected.day === day && selected.meal === meal;
  }

  selectSlot(day: MealDay, meal: MealType): void {
    if (this.isSlotTaken(day, meal) || this.isSaving() || this.isLoading()) {
      return;
    }
    this.selectedSlot.set({ day, meal });
  }

  onConfirm(): void {
    const selected = this.selectedSlot();
    if (!selected || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.mealPlanService
      .setSlot(selected.day, selected.meal, this.data.recipeId)
      .pipe(
        finalize(() => {
          this.isSaving.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
        },
        error: () => {
          this.errorMessage.set('Could not add this recipe to your meal plan. Please try again.');
        },
      });
  }
}
