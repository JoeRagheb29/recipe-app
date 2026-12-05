import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CUISINES, Cuisine } from '../../../core/models/recipe';

export interface CuisineDialogData {
  selected?: Cuisine | '';
}

@Component({
  selector: 'app-cuisine-dialog',
  standalone: false,
  styleUrl: './cuisine-dialog.css',
  templateUrl: './cuisine-dialog.html',
})
export class CuisineDialog {
  readonly dialogRef = inject<MatDialogRef<CuisineDialog, Cuisine | undefined>>(MatDialogRef);
  readonly data = inject<CuisineDialogData | null>(MAT_DIALOG_DATA, { optional: true });
  readonly cuisines = CUISINES;

  selectCuisine(cuisine: Cuisine): void {
    this.dialogRef.close(cuisine);
  }
}
