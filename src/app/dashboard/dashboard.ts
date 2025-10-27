import { ChangeDetectionStrategy, Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { TrainingModalComponent } from '../shared/training-modal/training-modal';
import { Sidebar } from '../shared/sidebar/sidebar';
import { TrainingService } from '../services/training.service';
import { NetworkStatusService } from '../services/network-status.service';
import { PwaService } from '../services/pwa.service';
import { Training } from '../services/training.service';

interface TrainingStep {
  title: string;
  description: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, TrainingModalComponent, Sidebar],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private networkStatus = inject(NetworkStatusService);
  public pwaService = inject(PwaService);
  
  showSidebar = signal(false);
  showTrainingModal = signal(false);
  showFabMenu = signal(false);
  editTrainingData = signal<any>(null);

  private isDesktop(): boolean {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768; // md breakpoint
    }
    return false;
  }

  userName = signal('Nuevo Usuario');
  profilePhoto = signal<string>('');
  runnerType = signal('Principiante');
  weeklyGoal = signal(25);
  
  // Estado de datos
  isOffline = signal<boolean>(false);
  dataFromCache = signal<boolean>(false);
  isDesktopView = signal<boolean>(false);
  
  // Datos dinámicos calculados desde entrenamientos
  userData = signal({
    streak: '0 días corriendo seguidos',
    target: {
      current: 0,
      goal: 25,
      percentage: 0
    },
    stats: {
      totalDistance: 0,
      peakDistance: 0,
      totalTrainings: 0,
      totalDuration: 0,
      avgPace: 0,
      avgDistance: 0
    },
    events: [
      {
        title: 'Carrera CDMX',
        description: 'Únete al maratón de 10KM en el centro histórico de la Ciudad de México',
        type: 'success'
      },
      {
        title: 'Ruta del Vino',
        description: 'Carrera de 5KM por los viñedos de Valle de Guadalupe',
        type: 'primary'
      }
    ]
  });

  toggleSidebar() {
    if (this.showSidebar()) {
      const backdrop = document.querySelector('.sidebar-backdrop-enter');
      const sidebar = document.querySelector('.sidebar-enter');
      
      if (backdrop && sidebar) {
        backdrop.classList.add('animate-reverse');
        sidebar.classList.add('animate-reverse');
        
        setTimeout(() => {
          this.showSidebar.set(false);
          backdrop.classList.remove('animate-reverse');
          sidebar.classList.remove('animate-reverse');
        }, 300);
      }
    } else {
      this.showSidebar.set(true);
    }
  }

  toggleFabMenu() {
    if (this.showFabMenu()) {
      // Agregar clase de salida para animación
      const fabMenu = document.querySelector('.fab-menu');
      if (fabMenu) {
        fabMenu.classList.add('fab-menu-exit');
        setTimeout(() => {
          this.showFabMenu.set(false);
        }, 300); // Tiempo de la animación de salida
      }
    } else {
      this.showFabMenu.set(true);
    }
  }

  openNewTraining() {
    this.showFabMenu.set(false);
    this.showTrainingModal.set(true);
  }

  openNewEvent() {
    this.showFabMenu.set(false);
    // TODO: Implementar modal de nuevo evento
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    const fabButton = target.closest('.fab-button');
    const fabMenu = target.closest('.fab-menu');

    // Cerrar menú si se hace click fuera del botón y del menú
    if (!fabButton && !fabMenu && this.showFabMenu()) {
      // Agregar clase de salida para animación
      const menuElement = document.querySelector('.fab-menu');
      if (menuElement) {
        menuElement.classList.add('fab-menu-exit');
        setTimeout(() => {
          this.showFabMenu.set(false);
        }, 300); // Tiempo de la animación de salida
      }
    }
  }

  toggleTrainingModal() {
    this.showTrainingModal.update(v => !v);
  }

  ngOnInit() {
    // Inicializar estado desktop
    this.isDesktopView.set(this.isDesktop());

    // Suscribirse al estado de conexión
    this.networkStatus.online$.subscribe(isOnline => {
      this.isOffline.set(!isOnline);
    });

    this.loadProfile();
    this.loadTrainingStats();
    
    // Revisar si hay un entrenamiento para editar
    const editData = localStorage.getItem('editTraining');
    if (editData) {
      try {
        const training = JSON.parse(editData);
        this.editTrainingData.set(training);
        this.showTrainingModal.set(true);
        localStorage.removeItem('editTraining'); // Limpiar después de usar
      } catch (error) {
        console.error('Error parsing edit training data:', error);
      }
    }
  }

  private async loadProfile() {
    try {
      const user = this.authService.currentUser();
      if (user) {
        const profileData = await this.authService.getProfile(user.uid);
        this.userName.set(profileData['displayName'] ?? 'Nuevo Usuario');
        this.profilePhoto.set(profileData['photoURL'] ?? '');
        this.runnerType.set(this.getRunnerTypeLabel(profileData['runnerType'] ?? 'principiante'));
        this.weeklyGoal.set(profileData['weeklyGoal'] ?? 25);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      // Mantener valores por defecto
    }
  }

  private async loadTrainingStats() {
    try {
      const user = this.authService.currentUser();
      if (user) {
        // Obtener entrenamientos de los últimos 30 días para estadísticas
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const trainings = await this.trainingService.getWeeklyTrainings(user.uid, startDate, endDate).toPromise() || [];

        // Determinar si los datos vienen de cache
        // Solo marcar como cache cuando estamos offline, ya que en ese caso
        // cualquier dato disponible viene necesariamente de cache
        const isFromCache = !this.networkStatus.isOnline;
        this.dataFromCache.set(isFromCache);

        // Si está offline y no hay datos cacheados, mostrar mensaje especial
        if (!this.networkStatus.isOnline && trainings.length === 0) {
          this.userData.set({
            streak: 'Sin datos disponibles offline',
            target: {
              current: 0,
              goal: this.weeklyGoal(),
              percentage: 0
            },
            stats: {
              totalDistance: 0,
              peakDistance: 0,
              totalTrainings: 0,
              totalDuration: 0,
              avgPace: 0,
              avgDistance: 0
            },
            events: this.userData().events
          });
          return;
        }

        // Calcular estadísticas
        const stats = this.calculateStats(trainings);

        const streak = this.calculateStreak(trainings);
        const target = this.calculateTarget(stats.totalDistance);

        this.userData.set({
          streak: `${streak} días corriendo seguidos`,
          target: target,
          stats: stats,
          events: this.userData().events // Mantener eventos hardcodeados por ahora
        });
      }
    } catch (error) {
      console.error('Error loading training stats:', error);
      // En caso de error, marcar como datos de cache si estamos offline
      this.dataFromCache.set(!this.networkStatus.isOnline);
    }
  }

  private calculateStats(trainings: Training[]) {
    if (trainings.length === 0) {
      return {
        totalDistance: 0,
        peakDistance: 0,
        totalTrainings: 0,
        totalDuration: 0,
        avgPace: 0,
        avgDistance: 0
      };
    }

    const totalDistance = trainings.reduce((sum, t) => {
      const distance = t.distance.total;
      return sum + distance;
    }, 0);

    const peakDistance = Math.max(...trainings.map(t => t.distance.total));
    const totalTrainings = trainings.length;
    const totalDuration = trainings.reduce((sum, t) => sum + t.duration.totalMinutes, 0);
    const avgDistance = totalDistance / totalTrainings;
    const avgPace = totalDistance > 0 ? totalDuration / totalDistance : 0; // min/km

    const finalStats = {
      totalDistance: Math.round(totalDistance * 10) / 10, // 1 decimal
      peakDistance: Math.round(peakDistance * 10) / 10,
      totalTrainings,
      totalDuration: Math.round(totalDuration),
      avgPace: Math.round(avgPace * 10) / 10, // 1 decimal
      avgDistance: Math.round(avgDistance * 10) / 10
    };

    return finalStats;
  }  private calculateStreak(trainings: Training[]): number {
    if (trainings.length === 0) return 0;

    // Ordenar por fecha descendente
    const sortedTrainings = trainings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (const training of sortedTrainings) {
      const trainingDate = new Date(training.date);
      trainingDate.setHours(0, 0, 0, 0);

      if (trainingDate.getTime() === currentDate.getTime()) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else if (trainingDate.getTime() < currentDate.getTime()) {
        // Si hay un día faltante, romper el streak
        break;
      }
    }

    return streak;
  }

  private getRunnerTypeLabel(type: string): string {
    switch (type) {
      case 'principiante': return 'Principiante';
      case 'intermedio': return 'Intermedio';
      case 'avanzado': return 'Avanzado';
      default: return 'Principiante';
    }
  }

  private calculateTarget(currentDistance: number) {
    // Usar el objetivo semanal configurado por el usuario
    const goal = this.weeklyGoal();
    const percentage = Math.min(Math.round((currentDistance / goal) * 100), 100);
    
    return {
      current: Math.round(currentDistance * 10) / 10,
      goal: goal,
      percentage: percentage
    };
  }

  formatDuration(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.round(totalMinutes % 60);
    
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  }

  closeTrainingModal() {
    this.showTrainingModal.set(false);
  }

  handleTrainingSave(trainingData: any) {
    // Limpiar datos de edición después de guardar
    this.editTrainingData.set(null);
    // El modal se cerrará cuando el usuario haga clic en "Volver al inicio"
  }

  goToTrainingHistory() {
    this.router.navigate(['/training-history']);
  }

  goToStats() {
    this.router.navigate(['/my-stats']);
  }

  goToProfile() {
    this.router.navigate(['/mi-perfil']);
  }

  async logout() {
    try {
      await this.authService.logout();
      await this.router.navigate(['/login']);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  }

  async installPwa() {
    console.log('Intentando instalar PWA desde botón personalizado');
    try {
      const result = await this.pwaService.installPwa();
      if (result.success) {
        console.log('PWA instalada exitosamente');
        alert('¡Aplicación instalada exitosamente!');
      } else {
        console.log('Instalación no completada:', result.message);
        alert(result.message);
      }
    } catch (error: any) {
      console.error('Error instalando PWA:', error);
      alert('Error al instalar la aplicación. Revisa la consola para más detalles.');
    }
  }
}
