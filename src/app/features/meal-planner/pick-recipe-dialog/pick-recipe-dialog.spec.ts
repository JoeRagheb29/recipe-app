import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { InteractionService } from '../../../core/services/interaction';
import { MealPlanService } from '../../../core/services/meal-plan';
import { RecipeService } from '../../../core/services/recipe';
import { SharedModule } from '../../../shared/shared-module';
import { PickRecipeDialog } from './pick-recipe-dialog';

describe('PickRecipeDialog', () => {
  let component: PickRecipeDialog;
  let fixture: ComponentFixture<PickRecipeDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [PickRecipeDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { day: 'monday', meal: 'breakfast' } },
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        { provide: RecipeService, useValue: { getAll: () => of([]) } },
        { provide: InteractionService, useValue: { watchSavedIds: () => of([]) } },
        {
          provide: MealPlanService,
          useValue: {
            setSlot: () => of(void 0),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(PickRecipeDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
