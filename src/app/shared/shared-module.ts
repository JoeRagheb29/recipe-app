import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterModule } from '@angular/router';
import { ConfirmDialog } from './components/confirm-dialog/confirm-dialog';
import { CuisineDialog } from './components/cuisine-dialog/cuisine-dialog';
import { RecipeCard } from './components/recipe-card/recipe-card';
import { UserAvatar } from './components/user-avatar/user-avatar';
import { TimeFormatPipe } from './pipes/time-format-pipe';
import { StarRating } from './components/star-rating/star-rating';
import { TimeAgoPipe } from './pipes/time-ago-pipe';
import { EditCommentDialog } from './components/edit-comment-dialog/edit-comment-dialog';
import { RecipeFilterPipe } from './pipes/recipe-filter-pipe';
import { AddToPlanDialog } from './components/add-to-plan-dialog/add-to-plan-dialog';
import { FollowButton } from './components/follow-button/follow-button';

const MATERIAL_MODULES = [
  MatButtonModule,
  MatCheckboxModule,
  MatChipsModule,
  MatDialogModule,
  MatFormFieldModule,
  MatIconModule,
  MatInputModule,
  MatProgressSpinnerModule,
  MatSelectModule,
  MatTooltipModule,
];

const SHARED_DECLARATIONS = [
  UserAvatar,
  RecipeCard,
  TimeFormatPipe,
  TimeAgoPipe,
  RecipeFilterPipe,
  StarRating,
  ConfirmDialog,
  CuisineDialog,
  EditCommentDialog,
  AddToPlanDialog,
  FollowButton,
];

@NgModule({
  declarations: [...SHARED_DECLARATIONS],
  imports: [CommonModule, ReactiveFormsModule, RouterModule, ...MATERIAL_MODULES],
  exports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    ...MATERIAL_MODULES,
    ...SHARED_DECLARATIONS,
  ],
})
export class SharedModule {}
