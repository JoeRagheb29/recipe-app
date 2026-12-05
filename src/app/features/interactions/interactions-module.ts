import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { CommentsSection } from './comments-section/comments-section';
import { LikeButton } from './like-button/like-button';
import { RatingForm } from './rating-form/rating-form';
import { ReviewsList } from './reviews-list/reviews-list';

const INTERACTION_COMPONENTS = [LikeButton, ReviewsList, RatingForm, CommentsSection];

@NgModule({
  declarations: [...INTERACTION_COMPONENTS],
  imports: [SharedModule],
  exports: [...INTERACTION_COMPONENTS],
})
export class InteractionsModule {}
