import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IngredientsList } from './ingredients-list';

describe('IngredientsList', () => {
  let component: IngredientsList;
  let fixture: ComponentFixture<IngredientsList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [IngredientsList],
    }).compileComponents();

    fixture = TestBed.createComponent(IngredientsList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
