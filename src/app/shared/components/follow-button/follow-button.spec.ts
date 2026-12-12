import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { ProfileService } from '../../../core/services/profile';
import { SharedModule } from '../../shared-module';
import { FollowButton } from './follow-button';

describe('FollowButton', () => {
  let component: FollowButton;
  let fixture: ComponentFixture<FollowButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { firebaseUser$: of({ uid: 'viewer-1' }) },
        },
        {
          provide: ProfileService,
          useValue: {
            isFollowing: () => of(false),
            toggleFollow: () => of(void 0),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FollowButton);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('userId', 'author-2');
    await fixture.whenStable();
  });

  it('should create and show Follow for another user', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Follow');
  });
});
