import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroupDirective,
  NgForm,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth';

const passwordsMatchValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const password = control.get('password')?.value as string | undefined;
  const confirmPassword = control.get('confirmPassword')?.value as string | undefined;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordMismatch: true };
};

// Tells Angular Material to show the form-level passwordMismatch error on Confirm Password.
class ConfirmPasswordErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(
    control: AbstractControl | null,
    form: FormGroupDirective | NgForm | null
  ): boolean {
    const isSubmitted = Boolean(form?.submitted);
    const hasControlError = Boolean(control?.invalid && (control.touched || isSubmitted));
    const hasMismatchError = Boolean(
      control?.parent?.hasError('passwordMismatch') && (control.touched || isSubmitted)
    );
    return hasControlError || hasMismatchError;
  }
}

@Component({
  selector: 'app-register',
  standalone: false,
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register implements OnDestroy {
  returnUrl: string | null;
  confirmErrorMatcher = new ConfirmPasswordErrorStateMatcher();
  registerForm;

  isSubmitting = false;
  hidePassword = true;
  hideConfirmPassword = true;
  errorMessage = '';

  private subscriptions = new Subscription();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    this.registerForm = this.fb.group(
      {
        displayName: ['', [Validators.required]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordsMatchValidator }
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const displayName = this.registerForm.value.displayName ?? '';
    const email = this.registerForm.value.email ?? '';
    const password = this.registerForm.value.password ?? '';

    this.subscriptions.add(
      this.authService.register(email, password, displayName).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.router.navigateByUrl(this.returnUrl || '/recipes');
        },
        error: (err: Error) => {
          this.isSubmitting = false;
          this.errorMessage = err.message;
          this.cdr.markForCheck();
        },
      })
    );
  }
}
