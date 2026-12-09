import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SaveButton } from './save-button';

describe('SaveButton', () => {
  let component: SaveButton;
  let fixture: ComponentFixture<SaveButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SaveButton],
    }).compileComponents();

    fixture = TestBed.createComponent(SaveButton);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
