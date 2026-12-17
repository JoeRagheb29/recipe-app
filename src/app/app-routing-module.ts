import { NgModule } from '@angular/core';
import { RouterModule, Routes, UrlMatchResult, UrlSegment } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

// Matches /search or /saved and forwards the full path to SearchSavedModule.
function searchSavedMatcher(url: UrlSegment[]): UrlMatchResult | null {
  if (url.length === 1 && (url[0].path === 'search' || url[0].path === 'saved')) {
    return { consumed: [] };
  }
  return null;
}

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
  {
    matcher: searchSavedMatcher,
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/search-saved/search-saved-module').then((m) => m.SearchSavedModule),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/profile/profile-module').then((m) => m.ProfileModule),
  },
  {
    path: 'meal-planner',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/meal-planner/meal-planner-module').then((m) => m.MealPlannerModule),
  },
  { path: '**', redirectTo: 'recipes' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
