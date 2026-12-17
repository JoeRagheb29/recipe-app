import { Component, Inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA } from '@angular/material/snack-bar';

@Component({
  selector: 'app-success-snackbar',
  standalone: false,
  styleUrl: './success-snackbar.css',
  templateUrl: './success-snackbar.html',
})
export class SuccessSnackbar {
  constructor(@Inject(MAT_SNACK_BAR_DATA) public message: string) {}
}
