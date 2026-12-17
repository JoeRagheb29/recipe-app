import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SuccessSnackbar } from '../components/success-snackbar/success-snackbar';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  constructor(private snackBar: MatSnackBar) {}

  /** Shows a green success snackbar with a check mark for 4 seconds. */
  success(message: string): void {
    this.snackBar.openFromComponent(SuccessSnackbar, {
      data: message,
      duration: 4000,
      panelClass: ['simmer-snackbar-success'],
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
}
