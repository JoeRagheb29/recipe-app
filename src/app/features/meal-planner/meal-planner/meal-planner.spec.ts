import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { MealPlanService } from '../../../core/services/meal-plan';
import { RecipeService } from '../../../core/services/recipe';
import { SharedModule } from '../../../shared/shared-module';
import { MealPlanner } from './meal-planner';

describe('MealPlanner', () => {
  let component: MealPlanner;
  let fixture: ComponentFixture<MealPlanner>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [MealPlanner],
      providers: [
        {
          provide: MealPlanService,
          useValue: {
            getWeekRangeLabel: () => 'This week',
            watchCurrentWeek: () => of([]),
            removeSlot: () => of(void 0),
          },
        },
        { provide: RecipeService, useValue: { getAll: () => of([]) } },
        { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(undefined) }) } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(MealPlanner);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
