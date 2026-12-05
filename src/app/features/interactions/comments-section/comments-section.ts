import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { filter, finalize, switchMap, tap } from 'rxjs';
import { Comment } from '../../../core/models/comment';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog';
import {
  EditCommentDialog,
  EditCommentDialogData,
} from '../../../shared/components/edit-comment-dialog/edit-comment-dialog';

function requiredTrimmedValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { required: true };
  }
  return null;
}

@Component({
  selector: 'app-comments-section',
  standalone: false,
  templateUrl: './comments-section.html',
  styleUrl: './comments-section.css',
})
export class CommentsSection {
  private readonly authService = inject(AuthService);
  private readonly interactionService = inject(InteractionService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly recipeId = input.required<string>();

  readonly currentUser = toSignal(this.authService.currentUser$, { initialValue: null });
  readonly comments = toSignal(
    toObservable(this.recipeId).pipe(switchMap((id) => this.interactionService.watchComments(id))),
    { initialValue: [] as Comment[] }
  );

  readonly isSubmitting = signal(false);
  readonly busyCommentId = signal<string | null>(null);
  readonly errorMessage = signal('');

  readonly commentForm = new FormGroup({
    text: new FormControl('', {
      nonNullable: true,
      validators: [requiredTrimmedValidator, Validators.maxLength(500)],
    }),
  });

  get currentUrl(): string {
    return this.router.url;
  }

  onSubmit(): void {
    if (this.commentForm.invalid || this.isSubmitting()) {
      this.commentForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const text = this.commentForm.controls.text.getRawValue();

    this.interactionService
      .addComment(this.recipeId(), text)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.commentForm.reset({ text: '' });
        },
        error: () => {
          this.errorMessage.set('Could not post your comment. Please try again.');
        },
      });
  }

  onEdit(comment: Comment): void {
    const dialogRef = this.dialog.open<
      EditCommentDialog,
      EditCommentDialogData,
      string | undefined
    >(EditCommentDialog, {
      width: '440px',
      data: { text: comment.text },
    });

    dialogRef
      .afterClosed()
      .pipe(
        filter(
          (nextText): nextText is string =>
            typeof nextText === 'string' &&
            nextText.trim().length > 0 &&
            nextText.trim() !== comment.text
        ),
        tap(() => {
          this.busyCommentId.set(comment.id);
          this.errorMessage.set('');
        }),
        switchMap((nextText) =>
          this.interactionService.editComment(this.recipeId(), comment.id, nextText)
        ),
        finalize(() => {
          this.busyCommentId.set(null);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        error: () => {
          this.errorMessage.set('Could not update your comment. Please try again.');
        },
      });
  }

  onDelete(comment: Comment): void {
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Delete comment?',
        message: 'This comment will be removed from the discussion.',
        confirmLabel: 'Delete comment',
        isDestructive: true,
      },
    });

    dialogRef
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        tap(() => {
          this.busyCommentId.set(comment.id);
          this.errorMessage.set('');
        }),
        switchMap(() => this.interactionService.deleteComment(this.recipeId(), comment.id)),
        finalize(() => {
          this.busyCommentId.set(null);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        error: () => {
          this.errorMessage.set('Could not delete your comment. Please try again.');
        },
      });
  }
}
