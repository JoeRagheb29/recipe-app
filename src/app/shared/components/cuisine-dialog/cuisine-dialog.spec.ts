import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SharedModule } from '../../shared-module';
import { CuisineDialog } from './cuisine-dialog';

describe('CuisineDialog', () => {
  let component: CuisineDialog;
  let fixture: ComponentFixture<CuisineDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        { provide: MAT_DIALOG_DATA, useValue: { selected: 'Italian' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CuisineDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.cuisines).toEqual(['Italian', 'Mediterranean', 'Mexican', 'American']);
  });
});
