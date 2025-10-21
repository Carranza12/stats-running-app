import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush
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
    } catch (error: any) {
      this.error = error.message || 'Error al iniciar sesión';
    }
  }
}