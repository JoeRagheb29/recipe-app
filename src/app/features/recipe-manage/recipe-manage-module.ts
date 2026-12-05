import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { RecipeForm } from './recipe-form/recipe-form';
import { RecipeManageRoutingModule } from './recipe-manage-routing-module';

@NgModule({
  declarations: [RecipeForm],
  imports: [SharedModule, RecipeManageRoutingModule],
})
export class RecipeManageModule {}
