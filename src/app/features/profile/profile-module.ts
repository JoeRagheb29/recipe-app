import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { Profile } from './profile/profile';
import { ProfileRoutingModule } from './profile-routing-module';

@NgModule({
  declarations: [Profile],
  imports: [SharedModule, ProfileRoutingModule],
})
export class ProfileModule {}
