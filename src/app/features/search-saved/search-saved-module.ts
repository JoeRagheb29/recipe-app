import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { Saved } from './saved/saved';
import { Search } from './search/search';
import { SearchSavedRoutingModule } from './search-saved-routing-module';

@NgModule({
  declarations: [Search, Saved],
  imports: [SharedModule, SearchSavedRoutingModule],
})
export class SearchSavedModule {}
