import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

const routes: Routes = [
  { path: '', redirectTo: 'recipes', pathMatch: 'full' },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth-module').then((m) => m.AuthModule),
  },
  {
    path: 'recipes/manage',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/recipe-manage/recipe-manage-module').then((m) => m.RecipeManageModule),
  },
  {
    path: 'recipes',
    loadChildren: () =>
      import('./features/recipe-discovery/recipe-discovery-module').then(
        (m) => m.RecipeDiscoveryModule
      ),
  },
  { path: '**', redirectTo: 'recipes' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
