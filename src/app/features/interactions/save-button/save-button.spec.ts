import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { InteractionService } from '../../../core/services/interaction';
import { SharedModule } from '../../../shared/shared-module';
import { SaveButton } from './save-button';

describe('SaveButton', () => {
  let component: SaveButton;
  let fixture: ComponentFixture<SaveButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [SaveButton],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn$: of(false) } },
        {
          provide: InteractionService,
          useValue: { isSaved: () => of(false), toggleSave: () => of(void 0) },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(SaveButton);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipeId', 'recipe-1');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
