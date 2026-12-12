import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import { NotificationService } from '../../../core/services/notification';
import { SharedModule } from '../../../shared/shared-module';
import { RatingForm } from './rating-form';

describe('RatingForm', () => {
  let component: RatingForm;
  let fixture: ComponentFixture<RatingForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [RatingForm],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn$: of(false) } },
        {
          provide: InteractionService,
          useValue: { getMyReview: () => of(undefined), saveReview: () => of(void 0) },
        },
        { provide: NotificationService, useValue: { success: () => undefined } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(RatingForm);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipeId', 'recipe-1');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
