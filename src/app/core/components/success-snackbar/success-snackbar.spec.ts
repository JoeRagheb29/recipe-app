import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_SNACK_BAR_DATA } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CoreModule } from '../../core-module';
import { AuthService } from '../../services/auth';
import { SuccessSnackbar } from './success-snackbar';

describe('SuccessSnackbar', () => {
  let component: SuccessSnackbar;
  let fixture: ComponentFixture<SuccessSnackbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CoreModule],
      providers: [
        provideRouter([]),
        { provide: MAT_SNACK_BAR_DATA, useValue: 'Recipe changes saved' },
        { provide: AuthService, useValue: { currentUser$: of(null), logout: () => of(void 0) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SuccessSnackbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Recipe changes saved');
  });
});
