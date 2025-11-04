import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../core/services/auth.service';

@Component({
  imports: [RouterModule, ReactiveFormsModule],
  selector: 'app-register',
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './register.css'
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  registerForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    displayName: ['', Validators.required]
  });

  errorMessage = '';

  async onSubmit() {
    if (this.registerForm.valid) {
      try {
        const { email, password, displayName } = this.registerForm.value;
        await this.authService.register(email, password, displayName);
        await this.router.navigate(['/dashboard']);
      } catch (error: unknown) {
        this.errorMessage = (error as Error).message;
      }
    }
  }
}
