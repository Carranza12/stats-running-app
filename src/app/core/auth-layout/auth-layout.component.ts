import { Component, signal, computed, inject, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { FabComponent } from '../../shared/fab';
import { TrainingService } from '../../core/services/training.service';
import { TrainingModalComponent } from '../../shared/training-modal/training-modal';
import { TrainingModalService } from '../../core/services/training-modal.service';
import { BottomNavigationComponent } from '../../shared/bottom-navigation';
import { DomSanitizer } from '@angular/platform-browser';
import { PageHeaderService } from '../../core/services/page-header.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';

@Component({
  selector: 'app-auth-layout',
  imports: [CommonModule, RouterOutlet, Sidebar, FabComponent, TrainingModalComponent, BottomNavigationComponent, PageHeaderComponent],
  templateUrl: './auth-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './auth-layout.component.css'
})
export class AuthLayoutComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private trainingModalService = inject(TrainingModalService);
  private sanitizer = inject(DomSanitizer);
  private pageHeaderService = inject(PageHeaderService);

  // Window width signals
  windowWidth = signal<number>(0);
  isDesktop = computed(() => this.windowWidth() >= 768);

  // Sidebar signals
  showSidebar = signal(false);
  isMobileView = signal<boolean>(true);

  // FAB Configuration
  fabConfig = signal({
    position: 'bottom-right' as const,
    mainColor: 'bg-blue-500 hover:bg-blue-600',
    size: 'md' as const,
    actions: [
      {
        label: 'Nuevo entrenamiento',
        icon: this.sanitizer.bypassSecurityTrustHtml(`<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>`),
        action: () => this.trainingModalService.openModal(),
        color: 'bg-blue-500 hover:bg-blue-600'
      }
    ]
  });

  // Page header configuration from service
  pageHeaderConfig = computed(() => this.pageHeaderService.config());

  // Training modal state from service
  get showTrainingModal() {
    return this.trainingModalService.showModal;
  }

  get editTrainingData() {
    return this.trainingModalService.editData;
  }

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

  closeTrainingModal() {
    this.trainingModalService.closeModal();
  }

  handleNavigation(route: string) {
    this.router.navigate([route]);
  }

  handleHeaderBack() {
    // Navigate back in history
    window.history.back();
  }
}