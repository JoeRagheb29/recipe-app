import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { RecipeDiscoveryRoutingModule } from './recipe-discovery-routing-module';
import { RecipeFeed } from './recipe-feed/recipe-feed';

@NgModule({
  declarations: [RecipeFeed],
  imports: [SharedModule, RecipeDiscoveryRoutingModule],
})
export class RecipeDiscoveryModule {}
