import { Component, signal, computed, inject, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Sidebar } from '../../shared/sidebar/sidebar';

@Component({
  selector: 'app-auth-layout',
  imports: [CommonModule, RouterOutlet, Sidebar],
  templateUrl: './auth-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './auth-layout.component.css'
})
export class AuthLayoutComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  // Window width signals
  windowWidth = signal<number>(0);
  isDesktop = computed(() => this.windowWidth() >= 768);

  // Sidebar signals
  showSidebar = signal(false);
  isMobileView = signal<boolean>(true);

  constructor() {
    // Initialize window width
    this.updateWindowWidth();

    // Use effect to handle window resize without HostListener
    effect(() => {
      if (typeof window !== 'undefined') {
        const handleResize = () => this.updateWindowWidth();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
      }
      return () => {}; // Empty cleanup function
    });
  }

  private updateWindowWidth() {
    if (typeof window !== 'undefined') {
      this.windowWidth.set(window.innerWidth);
    } else {
      this.windowWidth.set(0); // Default for SSR
    }
  }

  // User data for sidebar
  userName = computed(() => {
    const user = this.authService.currentUser();
    return user?.displayName || user?.email?.split('@')[0] || 'Usuario';
  });

  profilePhoto = computed(() => {
    const user = this.authService.currentUser();
    return user?.photoURL || '';
  });

  runnerType = computed(() => {
    // This could be stored in user profile or local storage
    // For now, return a default value
    return 'Corredor';
  });

  toggleSidebar() {
    this.showSidebar.update(v => !v);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}