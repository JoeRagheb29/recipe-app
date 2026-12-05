import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { InteractionsModule } from '../interactions/interactions-module';
import { IngredientsList } from './ingredients-list/ingredients-list';
import { NutritionFacts } from './nutrition-facts/nutrition-facts';
import { RecipeDetails } from './recipe-details/recipe-details';
import { RecipeDiscoveryRoutingModule } from './recipe-discovery-routing-module';
import { RecipeFeed } from './recipe-feed/recipe-feed';
import { StepsList } from './steps-list/steps-list';

@NgModule({
  declarations: [RecipeFeed, RecipeDetails, IngredientsList, StepsList, NutritionFacts],
  imports: [SharedModule, InteractionsModule, RecipeDiscoveryRoutingModule],
})
export class RecipeDiscoveryModule {}
