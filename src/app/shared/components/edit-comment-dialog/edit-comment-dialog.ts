import { Component, inject } from '@angular/core';
import { AbstractControl, FormControl, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

export interface EditCommentDialogData {
  text: string;
}

function requiredTrimmedValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { required: true };
  }
  return null;
}

@Component({
  selector: 'app-edit-comment-dialog',
  standalone: false,
  templateUrl: './edit-comment-dialog.html',
  styleUrl: './edit-comment-dialog.css',
})
export class EditCommentDialog {
  readonly dialogRef = inject<MatDialogRef<EditCommentDialog, string | undefined>>(MatDialogRef);
  readonly data = inject<EditCommentDialogData>(MAT_DIALOG_DATA);

  readonly textControl = new FormControl(this.data?.text ?? '', {
    nonNullable: true,
    validators: [requiredTrimmedValidator, Validators.maxLength(500)],
  });

  onSave(): void {
    if (this.textControl.invalid) {
      this.textControl.markAsTouched();
      return;
    }

    this.dialogRef.close(this.textControl.value.trim());
  }
}
