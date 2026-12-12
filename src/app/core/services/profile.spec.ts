import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { firstValueFrom, of } from 'rxjs';
import { AuthService } from './auth';
import { ProfileService } from './profile';

describe('ProfileService', () => {
  let service: ProfileService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: Firestore, useValue: {} },
        {
          provide: AuthService,
          useValue: { firebaseUser$: of(null), currentUser$: of(null) },
        },
      ],
    });
    service = TestBed.inject(ProfileService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('returns safe fallbacks for empty userId', async () => {
    expect(await firstValueFrom(service.watchUser(''))).toBeUndefined();
    expect(await firstValueFrom(service.watchFollowerCount(''))).toBe(0);
    expect(await firstValueFrom(service.isFollowing(''))).toBe(false);
  });
});
