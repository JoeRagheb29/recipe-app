import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NutritionFacts } from './nutrition-facts';

describe('NutritionFacts', () => {
  let component: NutritionFacts;
  let fixture: ComponentFixture<NutritionFacts>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [NutritionFacts],
    }).compileComponents();

    fixture = TestBed.createComponent(NutritionFacts);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
