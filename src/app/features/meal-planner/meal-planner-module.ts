import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { MealPlannerRoutingModule } from './meal-planner-routing-module';
import { MealPlanner } from './meal-planner/meal-planner';
import { PickRecipeDialog } from './pick-recipe-dialog/pick-recipe-dialog';
import { ShoppingList } from './shopping-list/shopping-list';

@NgModule({
  declarations: [MealPlanner, PickRecipeDialog, ShoppingList],
  imports: [SharedModule, MealPlannerRoutingModule],
})
export class MealPlannerModule {}
