import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { of } from 'rxjs';
import { AuthService } from './auth';
import { MealPlanService } from './meal-plan';

describe('MealPlanService', () => {
  let service: MealPlanService;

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
    service = TestBed.inject(MealPlanService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
    expect(service.getCurrentWeekStart()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
