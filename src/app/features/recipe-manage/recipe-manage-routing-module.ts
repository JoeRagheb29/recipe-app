import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RecipeForm } from './recipe-form/recipe-form';

const routes: Routes = [
  { path: 'new', component: RecipeForm },
  { path: ':id/edit', component: RecipeForm },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RecipeManageRoutingModule {}
