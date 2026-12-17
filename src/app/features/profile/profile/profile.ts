import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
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
export class Profile implements OnInit, OnDestroy {
  profile: User | undefined = undefined;
  recipes: Recipe[] = [];
  followerCount = 0;
  isLoading = true;
  loadError = '';
  deleteError = '';
  deletingRecipeId: string | null = null;

  private currentUser: User | null = null;
  private activeUserId = '';
  private loadedProfileDoc: User | undefined = undefined;
  private profileLoaded = false;
  private recipesLoaded = false;
  private followersLoaded = false;

  private subscriptions = new Subscription();
  private profileSubs?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private authService: AuthService,
    private profileService: ProfileService,
    private recipeService: RecipeService,
    private notificationService: NotificationService,
    private cdr: ChangeDetectorRef
  ) {}

  get isOwnProfile(): boolean {
    return this.profile !== undefined && this.profile.uid === this.currentUser?.uid;
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.currentUser$.subscribe((user) => {
        this.currentUser = user;
        this.updateResolvedProfile();
      })
    );

    this.subscriptions.add(
      this.route.paramMap.subscribe((params) => {
        const userId = params.get('id')?.trim();
        if (userId) {
          this.loadProfile(userId);
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.profileSubs?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  editRecipe(recipeId?: string): void {
    if (!recipeId) {
      return;
    }
    this.router.navigate(['/recipes/manage', recipeId, 'edit']);
  }

  deleteRecipe(recipe: Recipe): void {
    if (!recipe.id || this.deletingRecipeId) {
      return;
    }

    const recipeId = recipe.id;
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Delete recipe?',
        message: `${recipe.title} will be removed from your profile. This can't be undone.`,
        confirmLabel: 'Delete recipe',
        isDestructive: true,
      },
    });

    this.subscriptions.add(
      dialogRef.afterClosed().subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.deletingRecipeId = recipeId;
        this.deleteError = '';
        this.cdr.markForCheck();

        this.subscriptions.add(
          this.recipeService.delete(recipeId).subscribe({
            next: () => {
              this.deletingRecipeId = null;
              this.notificationService.success(`${recipe.title} was deleted`);
              this.cdr.markForCheck();
            },
            error: (error) => {
              console.error('profile recipe delete failed', error);
              this.deletingRecipeId = null;
              this.deleteError = 'Could not delete this recipe. Please try again.';
              this.cdr.markForCheck();
            },
          })
        );
      })
    );
  }

  private loadProfile(userId: string): void {
    this.profileSubs?.unsubscribe();
    this.profileSubs = new Subscription();

    this.activeUserId = userId;
    this.isLoading = true;
    this.loadError = '';
    this.deleteError = '';
    this.loadedProfileDoc = undefined;
    this.profile = undefined;
    this.recipes = [];
    this.followerCount = 0;
    this.profileLoaded = false;
    this.recipesLoaded = false;
    this.followersLoaded = false;
    this.cdr.markForCheck();

    const handleError = (error: unknown) => {
      console.error('profile load failed', error);
      this.profile = undefined;
      this.recipes = [];
      this.followerCount = 0;
      this.loadError = 'Unable to load this profile right now. Please try again shortly.';
      this.isLoading = false;
      this.cdr.markForCheck();
    };

    this.profileSubs.add(
      this.profileService.watchUser(userId).subscribe({
        next: (userDoc) => {
          this.loadedProfileDoc = userDoc;
          this.profileLoaded = true;
          this.updateResolvedProfile();
        },
        error: handleError,
      })
    );

    this.profileSubs.add(
      this.recipeService.getByAuthor(userId).subscribe({
        next: (recipes) => {
          this.recipes = [...recipes].sort(
            (left, right) =>
              (right.createdAt?.toMillis?.() ?? 0) - (left.createdAt?.toMillis?.() ?? 0)
          );
          this.recipesLoaded = true;
          this.finishLoadingIfReady();
        },
        error: handleError,
      })
    );

    this.profileSubs.add(
      this.profileService.watchFollowerCount(userId).subscribe({
        next: (count) => {
          this.followerCount = count;
          this.followersLoaded = true;
          this.finishLoadingIfReady();
        },
        error: handleError,
      })
    );
  }

  private updateResolvedProfile(): void {
    this.profile =
      this.loadedProfileDoc ??
      (this.currentUser && this.currentUser.uid === this.activeUserId
        ? this.currentUser
        : undefined);
    this.finishLoadingIfReady();
  }

  private finishLoadingIfReady(): void {
    if (this.profileLoaded && this.recipesLoaded && this.followersLoaded) {
      this.isLoading = false;
    }
    this.cdr.markForCheck();
  }
}
