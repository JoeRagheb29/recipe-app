import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import {
  catchError,
  combineLatest,
  distinctUntilChanged,
  filter,
  finalize,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { Recipe } from '../../../core/models/recipe';
import { User } from '../../../core/models/user';
import { AuthService } from '../../../core/services/auth';
import { NotificationService } from '../../../core/services/notification';
import { ProfileService } from '../../../core/services/profile';
import { RecipeService } from '../../../core/services/recipe';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-profile',
  standalone: false,
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly recipeService = inject(RecipeService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly currentUser = toSignal(this.authService.currentUser$, { initialValue: null });
  readonly profile = signal<User | undefined>(undefined);
  readonly recipes = signal<Recipe[]>([]);
  readonly followerCount = signal(0);
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly deleteError = signal('');
  readonly deletingRecipeId = signal<string | null>(null);
  readonly isOwnProfile = computed(
    () => this.profile()?.uid === this.currentUser()?.uid && this.profile() !== undefined
  );
  readonly profileNotFound = computed(
    () => !this.isLoading() && !this.loadError() && this.profile() === undefined
  );

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        filter((id): id is string => id !== null && id.trim().length > 0),
        distinctUntilChanged(),
        tap(() => {
          this.isLoading.set(true);
          this.loadError.set('');
          this.deleteError.set('');
          this.profile.set(undefined);
          this.recipes.set([]);
          this.followerCount.set(0);
        }),
        switchMap((userId) =>
          combineLatest([
            this.profileService.watchUser(userId),
            this.recipeService.getByAuthor(userId),
            this.profileService.watchFollowerCount(userId),
            this.authService.currentUser$,
          ]).pipe(
            map(([profile, recipes, followers, currentUser]) => {
              const resolvedProfile =
                profile ?? (currentUser && currentUser.uid === userId ? currentUser : undefined);

              return {
                profile: resolvedProfile,
                recipes: [...recipes].sort(
                  (left, right) =>
                    (right.createdAt?.toMillis?.() ?? 0) - (left.createdAt?.toMillis?.() ?? 0)
                ),
                followers,
                loadError: '',
              };
            }),
            catchError((error: unknown) => {
              console.error('profile load failed', error);
              return of({
                profile: undefined,
                recipes: [] as Recipe[],
                followers: 0,
                loadError: 'Unable to load this profile right now. Please try again shortly.',
              });
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ profile, recipes, followers, loadError }) => {
        this.profile.set(profile);
        this.recipes.set(recipes);
        this.followerCount.set(followers);
        this.loadError.set(loadError);
        this.isLoading.set(false);
      });
  }

  editRecipe(recipeId?: string): void {
    if (!recipeId) {
      return;
    }
    void this.router.navigate(['/recipes/manage', recipeId, 'edit']);
  }

  deleteRecipe(recipe: Recipe): void {
    if (!recipe.id || this.deletingRecipeId()) {
      return;
    }

    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Delete recipe?',
        message: `${recipe.title} will be removed from your profile. This can't be undone.`,
        confirmLabel: 'Delete recipe',
        isDestructive: true,
      },
    });

    dialogRef
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        tap(() => {
          this.deletingRecipeId.set(recipe.id ?? null);
          this.deleteError.set('');
        }),
        switchMap(() => this.recipeService.delete(recipe.id!)),
        finalize(() => this.deletingRecipeId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => this.notificationService.success(`${recipe.title} was deleted`),
        error: (error: unknown) => {
          console.error('profile recipe delete failed', error);
          this.deleteError.set('Could not delete this recipe. Please try again.');
        },
      });
  }
}
