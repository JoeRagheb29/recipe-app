import { Component, Inject } from '@angular/core';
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
  textControl: FormControl<string>;

  constructor(
    public dialogRef: MatDialogRef<EditCommentDialog, string | undefined>,
    @Inject(MAT_DIALOG_DATA) public data: EditCommentDialogData
  ) {
    this.textControl = new FormControl(this.data?.text ?? '', {
      nonNullable: true,
      validators: [requiredTrimmedValidator, Validators.maxLength(500)],
    });
  }

  onSave(): void {
    if (this.textControl.invalid) {
      this.textControl.markAsTouched();
      return;
    }

    this.dialogRef.close(this.textControl.value.trim());
  }
}
