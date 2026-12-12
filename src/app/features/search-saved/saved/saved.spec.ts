import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of } from 'rxjs';
import { InteractionService } from '../../../core/services/interaction';
import { RecipeService } from '../../../core/services/recipe';
import { SharedModule } from '../../../shared/shared-module';
import { Saved } from './saved';

describe('Saved', () => {
  let component: Saved;
  let fixture: ComponentFixture<Saved>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [Saved],
      providers: [
        { provide: RecipeService, useValue: { getAll: () => of([]) } },
        { provide: InteractionService, useValue: { watchSavedIds: () => of([]) } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(Saved);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
