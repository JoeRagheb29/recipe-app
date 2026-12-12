import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import { NotificationService } from '../../../core/services/notification';
import { RecipeService } from '../../../core/services/recipe';
import { SharedModule } from '../../../shared/shared-module';
import { RecipeDetails } from './recipe-details';

describe('RecipeDetails', () => {
  let component: RecipeDetails;
  let fixture: ComponentFixture<RecipeDetails>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [RecipeDetails],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'recipe-1' })) },
        },
        { provide: AuthService, useValue: { isLoggedIn$: of(false) } },
        {
          provide: RecipeService,
          useValue: { watchById: () => of(undefined) },
        },
        { provide: InteractionService, useValue: { watchReviews: () => of([]) } },
        { provide: NotificationService, useValue: { success: () => undefined } },
        { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(undefined) }) } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeDetails);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
