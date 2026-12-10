import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddToPlanDialog } from './add-to-plan-dialog';

describe('AddToPlanDialog', () => {
  let component: AddToPlanDialog;
  let fixture: ComponentFixture<AddToPlanDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddToPlanDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(AddToPlanDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
