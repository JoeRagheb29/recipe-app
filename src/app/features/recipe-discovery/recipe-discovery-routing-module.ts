import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RecipeDetails } from './recipe-details/recipe-details';
import { RecipeFeed } from './recipe-feed/recipe-feed';

const routes: Routes = [
  { path: '', component: RecipeFeed },
  { path: ':id', component: RecipeDetails },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RecipeDiscoveryRoutingModule {}
