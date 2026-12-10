import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PickRecipeDialog } from './pick-recipe-dialog';

describe('PickRecipeDialog', () => {
  let component: PickRecipeDialog;
  let fixture: ComponentFixture<PickRecipeDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PickRecipeDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(PickRecipeDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
