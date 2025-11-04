import { Component, input, output, inject, computed, signal, viewChild, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [],
  templateUrl: './sidebar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './sidebar.css'
})
export class Sidebar {
  private router = inject(Router);

  // Inputs para datos del usuario
  userName = input<string>('Nuevo Usuario');
  profilePhoto = input<string>('');
  runnerType = input<string>('Principiante');
  isMobile = input<boolean>(false);
  isOpen = input<boolean>(false);

  // Outputs para eventos del componente padre
  closeMobileSidebar = output<void>();
  logout = output<void>();

  // Estado del modal de confirmación
  showLogoutModal = signal(false);

  // ViewChild para elementos del DOM
  private backdrop = viewChild<ElementRef>('sidebarBackdropEnter');
  private sidebar = viewChild<ElementRef>('sidebarEnter');

  // Estado activo basado en la ruta actual
  isDashboardActive = computed(() => this.router.url === '/dashboard');
  isStatsActive = computed(() => this.router.url === '/my-stats');
  isTrainingHistoryActive = computed(() => this.router.url === '/training-history');
  isProfileActive = computed(() => this.router.url === '/mi-perfil');

  // Función helper para obtener clases del botón
  getButtonClasses(isActive: boolean): string {
    const baseClasses = 'flex items-center space-x-3 p-3 rounded-lg w-full text-left transition-colors';
    if (isActive) {
      return `${baseClasses} text-blue-500 bg-blue-500/10`;
    } else {
      return `${baseClasses} text-gray-300 hover:text-white hover:bg-gray-800`;
    }
  }

  constructor() {
    // Constructor vacío - sin logs de debug
    console.log("isOpen:", this.isOpen());
    console.log("this.isMobile:", this.isMobile());
  }

  goToTrainingHistory() {
    this.router.navigate(['/training-history']);
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  goToStats() {
    this.router.navigate(['/my-stats']);
  }

  goToProfile() {
    this.router.navigate(['/mi-perfil']);
  }

  onLogoutClick() {
    this.showLogoutModal.set(true);
  }

  confirmLogout() {
    this.showLogoutModal.set(false);
    this.logout.emit();
  }

  cancelLogout() {
    this.showLogoutModal.set(false);
  }

  // Método para manejar el toggle del sidebar móvil
  toggleSidebar() {
    console.log("toggle sidebar....")
    if (this.isOpen()) {
      // Cerrar con animación
      const backdropEl = this.backdrop()?.nativeElement;
      const sidebarEl = this.sidebar()?.nativeElement;

      if (backdropEl && sidebarEl) {
        backdropEl.classList.add('animate-reverse');
        sidebarEl.classList.add('animate-reverse');

        setTimeout(() => {
          this.closeMobileSidebar.emit(); // Notificar al padre para cambiar isOpen
          backdropEl.classList.remove('animate-reverse');
          sidebarEl.classList.remove('animate-reverse');
        }, 300);
      }
    } else {
      // Abrir (el padre maneja setear isOpen a true)
      this.closeMobileSidebar.emit(); // Placeholder, el padre lo maneja
    }
  }
}
