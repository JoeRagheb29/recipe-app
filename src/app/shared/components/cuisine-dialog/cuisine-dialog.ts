import { Component, Inject, Optional } from '@angular/core';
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
  cuisines = CUISINES;

  constructor(
    public dialogRef: MatDialogRef<CuisineDialog, Cuisine | undefined>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: CuisineDialogData | null
  ) {}

  selectCuisine(cuisine: Cuisine): void {
    this.dialogRef.close(cuisine);
  }
}
