import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CuisineDialog } from './cuisine-dialog';

describe('CuisineDialog', () => {
  let component: CuisineDialog;
  let fixture: ComponentFixture<CuisineDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CuisineDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(CuisineDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
