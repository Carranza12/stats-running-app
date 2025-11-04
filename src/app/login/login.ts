import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [RouterModule, FormsModule],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './login.css'
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = '';

  async login() {
    try {
      this.error = '';
      await this.authService.login(this.email, this.password);
      await this.router.navigate(['/dashboard']);
    } catch (error: unknown) {
      this.error = (error as Error).message || 'Error al iniciar sesión';
    }
  }
}