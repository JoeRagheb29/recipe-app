import { Service, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SuccessSnackbar } from '../components/success-snackbar/success-snackbar';

@Service()
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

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
