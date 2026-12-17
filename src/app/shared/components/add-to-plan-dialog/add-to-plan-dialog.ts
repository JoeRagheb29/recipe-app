import { ChangeDetectorRef, Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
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
export class AddToPlanDialog implements OnInit, OnDestroy {
  mealDays = MEAL_DAYS;
  mealTypes = MEAL_TYPES;
  weekRange: string;

  takenSlotKeys: string[] = [];
  selectedSlot: { day: MealDay; meal: MealType } | null = null;
  isLoading = true;
  isSaving = false;
  errorMessage = '';

  private subscriptions = new Subscription();

  constructor(
    public dialogRef: MatDialogRef<AddToPlanDialog, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: AddToPlanDialogData,
    private mealPlanService: MealPlanService,
    private cdr: ChangeDetectorRef
  ) {
    this.weekRange = this.mealPlanService.getWeekRangeLabel();
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.mealPlanService.watchCurrentWeek().subscribe({
        next: (entries) => {
          this.takenSlotKeys = entries.map((entry) => `${entry.day}_${entry.meal}`);
          if (
            this.selectedSlot &&
            this.isSlotTaken(this.selectedSlot.day, this.selectedSlot.meal)
          ) {
            this.selectedSlot = null;
          }
          this.isLoading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.isLoading = false;
          this.errorMessage = 'Unable to load your current week plan.';
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  isSlotTaken(day: MealDay, meal: MealType): boolean {
    return this.takenSlotKeys.includes(`${day}_${meal}`);
  }

  isSlotSelected(day: MealDay, meal: MealType): boolean {
    return (
      this.selectedSlot !== null &&
      this.selectedSlot.day === day &&
      this.selectedSlot.meal === meal
    );
  }

  selectSlot(day: MealDay, meal: MealType): void {
    if (this.isSlotTaken(day, meal) || this.isSaving || this.isLoading) {
      return;
    }
    this.selectedSlot = { day, meal };
  }

  onConfirm(): void {
    if (!this.selectedSlot || this.isSaving) {
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';

    this.subscriptions.add(
      this.mealPlanService
        .setSlot(this.selectedSlot.day, this.selectedSlot.meal, this.data.recipeId)
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.dialogRef.close(true);
          },
          error: () => {
            this.isSaving = false;
            this.errorMessage = 'Could not add this recipe to your meal plan. Please try again.';
            this.cdr.markForCheck();
          },
        })
    );
  }
}
