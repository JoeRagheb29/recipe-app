import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { MealPlanService } from '../../../core/services/meal-plan';
import { SharedModule } from '../../shared-module';
import { AddToPlanDialog } from './add-to-plan-dialog';

describe('AddToPlanDialog', () => {
  let component: AddToPlanDialog;
  let fixture: ComponentFixture<AddToPlanDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        { provide: MAT_DIALOG_DATA, useValue: { recipeId: 'recipe-1' } },
        {
          provide: MealPlanService,
          useValue: {
            getWeekRangeLabel: () => 'Dec 7 - Dec 13',
            watchCurrentWeek: () => of([]),
            setSlot: () => of(void 0),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddToPlanDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.isLoading()).toBe(false);
  });
});
