import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Saved } from './saved/saved';
import { Search } from './search/search';

const routes: Routes = [
  { path: 'search', component: Search },
  { path: 'saved', component: Saved },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SearchSavedRoutingModule {}
