import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RecipeFeed } from './recipe-feed/recipe-feed';

const routes: Routes = [{ path: '', component: RecipeFeed }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RecipeDiscoveryRoutingModule {}
