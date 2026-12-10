import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MealPlanner } from './meal-planner/meal-planner';
import { ShoppingList } from './shopping-list/shopping-list';

const routes: Routes = [
  { path: '', component: MealPlanner },
  { path: 'shopping-list', component: ShoppingList },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MealPlannerRoutingModule {}
