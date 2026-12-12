import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SharedModule } from '../../shared-module';
import { EditCommentDialog } from './edit-comment-dialog';

describe('EditCommentDialog', () => {
  let component: EditCommentDialog;
  let fixture: ComponentFixture<EditCommentDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        { provide: MAT_DIALOG_DATA, useValue: { text: 'Initial comment' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EditCommentDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.textControl.value).toBe('Initial comment');
  });
});
