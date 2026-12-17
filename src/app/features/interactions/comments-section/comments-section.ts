import {
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Comment } from '../../../core/models/comment';
import { User } from '../../../core/models/user';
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
export class CommentsSection implements OnInit, OnChanges, OnDestroy {
  @Input() recipeId = '';

  currentUser: User | null = null;
  comments: Comment[] = [];

  isSubmitting = false;
  busyCommentId: string | null = null;
  errorMessage = '';

  commentForm = new FormGroup({
    text: new FormControl('', {
      nonNullable: true,
      validators: [requiredTrimmedValidator, Validators.maxLength(500)],
    }),
  });

  private subscriptions = new Subscription();
  private commentsSub?: Subscription;

  constructor(
    private authService: AuthService,
    private interactionService: InteractionService,
    private dialog: MatDialog,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.currentUser$.subscribe((user) => {
        this.currentUser = user;
        this.cdr.markForCheck();
      })
    );

    this.watchComments();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recipeId'] && !changes['recipeId'].firstChange) {
      this.watchComments();
    }
  }

  ngOnDestroy(): void {
    this.commentsSub?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  get currentUrl(): string {
    return this.router.url;
  }

  onSubmit(): void {
    if (this.commentForm.invalid || this.isSubmitting) {
      this.commentForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const text = this.commentForm.controls.text.value;

    this.subscriptions.add(
      this.interactionService.addComment(this.recipeId, text).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.commentForm.reset({ text: '' });
          this.cdr.markForCheck();
        },
        error: () => {
          this.isSubmitting = false;
          this.errorMessage = 'Could not post your comment. Please try again.';
          this.cdr.markForCheck();
        },
      })
    );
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

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((nextText) => {
        if (!nextText || nextText.trim().length === 0 || nextText.trim() === comment.text) {
          return;
        }

        this.busyCommentId = comment.id;
        this.errorMessage = '';
        this.cdr.markForCheck();

        this.subscriptions.add(
          this.interactionService.editComment(this.recipeId, comment.id, nextText).subscribe({
            next: () => {
              this.busyCommentId = null;
              this.cdr.markForCheck();
            },
            error: () => {
              this.busyCommentId = null;
              this.errorMessage = 'Could not update your comment. Please try again.';
              this.cdr.markForCheck();
            },
          })
        );
      })
    );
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

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.busyCommentId = comment.id;
        this.errorMessage = '';
        this.cdr.markForCheck();

        this.subscriptions.add(
          this.interactionService.deleteComment(this.recipeId, comment.id).subscribe({
            next: () => {
              this.busyCommentId = null;
              this.cdr.markForCheck();
            },
            error: () => {
              this.busyCommentId = null;
              this.errorMessage = 'Could not delete your comment. Please try again.';
              this.cdr.markForCheck();
            },
          })
        );
      })
    );
  }

  private watchComments(): void {
    this.commentsSub?.unsubscribe();
    this.comments = [];

    if (!this.recipeId) {
      return;
    }

    this.commentsSub = this.interactionService.watchComments(this.recipeId).subscribe((list) => {
      this.comments = list;
      this.cdr.markForCheck();
    });
  }
}
