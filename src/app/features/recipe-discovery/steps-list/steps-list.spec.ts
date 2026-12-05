import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StepsList } from './steps-list';

describe('StepsList', () => {
  let component: StepsList;
  let fixture: ComponentFixture<StepsList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StepsList],
    }).compileComponents();

    fixture = TestBed.createComponent(StepsList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
