import { Component, inject, signal, OnInit, ChangeDetectionStrategy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../core/services/auth.service';
import { Router } from '@angular/router';
import { TrainingService } from '../core/services/training.service';
import { NetworkStatusService } from '../core/services/network-status.service';
import { PwaService } from '../core/services/pwa.service';
import { Training } from '../core/services/training.service';
import { TrainingModalService } from '../core/services/training-modal.service';
import { DashboardSkeletonComponent } from '../shared/dashboard-skeleton';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, DashboardSkeletonComponent],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private networkStatus = inject(NetworkStatusService);
  private trainingModalService = inject(TrainingModalService);
  public pwaService = inject(PwaService);

  showSidebar = signal(false);
  editTrainingData = signal<any>(null);
  isLoadingData = signal(true);
  private dataLoaded = signal(false);

  // Effect en el contexto de inyección
  private userDataEffect = effect(() => {
    const user = this.authService.currentUser();
    if (user && !this.dataLoaded()) {
      this.dataLoaded.set(true);
      this.loadUserData();
    } else if (!user) {
      this.dataLoaded.set(false);
      this.resetToDefaults();
    }
  });

  private isMobile(): boolean {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return true;
  }

  userName = signal('Nuevo Usuario');
  profilePhoto = signal<string>('');
  runnerType = signal('Principiante');
  weeklyGoal = signal(25);

  isOffline = signal<boolean>(false);
  dataFromCache = signal<boolean>(false);
  isMobileView = signal<boolean>(true);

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
    this.showSidebar.update(v => !v);
  }

  ngOnInit() {
    this.isMobileView.set(this.isMobile());

    this.networkStatus.online$.subscribe(isOnline => {
      this.isOffline.set(!isOnline);
    });

    const editData = localStorage.getItem('editTraining');
    if (editData) {
      try {
        const training = JSON.parse(editData);
        this.trainingModalService.openModal(training);
        localStorage.removeItem('editTraining');
      } catch (error) {
        console.error('Error parsing edit training data:', error);
      }
    }
  }

  private async loadUserData() {
    const user = this.authService.currentUser();
    console.log('Loading user data for:', user);

    if (user) {
      this.isLoadingData.set(true);
 
        this.loadProfile(),
        this.loadTrainingStats()
      
    } else {
      // Usuario no disponible, usar valores por defecto
      console.log('No user available, using defaults');
      this.resetToDefaults();
    }
  }

  private resetToDefaults() {
    this.userName.set('Nuevo Usuario');
    this.profilePhoto.set('');
    this.runnerType.set('Principiante');
    this.weeklyGoal.set(25);
    this.userData.set({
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
    this.dataFromCache.set(false);
    this.isLoadingData.set(false);
  }

  private async loadProfile() {
    try {
      const user = this.authService.currentUser();
      console.log('Loading profile for user:', user?.uid);

      if (user) {
        const profileData = await this.authService.getProfile(user.uid) as Record<string, unknown>;
        console.log('Profile data:', profileData);
        this.userName.set((profileData['displayName'] as string) || 'Nuevo Usuario');
        this.profilePhoto.set((profileData['photoURL'] as string) ?? '');
        this.runnerType.set(this.getRunnerTypeLabel((profileData['runnerType'] as string) ?? 'principiante'));
        this.weeklyGoal.set((profileData['weeklyGoal'] as number) ?? 25);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      this.isLoadingData.set(false);
    }
  }

  private async loadTrainingStats() {
    try {
      const user = this.authService.currentUser();
      console.log('Loading training stats for user:', user?.uid);

      if (user) {
        // Calcular fechas de la semana actual (lunes a domingo)
        const now = new Date();
        const dayOfWeek = now.getDay(); // 0 = domingo, 1 = lunes, etc.
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Si es domingo, retroceder 6 días
        
        const monday = new Date(now);
        monday.setDate(now.getDate() + mondayOffset);
        
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        
        const startDate = monday.toISOString().split('T')[0];
        const endDate = sunday.toISOString().split('T')[0];
        
        console.log(`Loading training stats for current week: ${startDate} to ${endDate}`);

        const trainings = await this.trainingService.getWeeklyTrainings(user.uid, startDate, endDate).toPromise() || [];

        // Determinar si los datos vienen de cache
        // Solo marcar como cache cuando estamos offline, ya que en ese caso
        // cualquier dato disponible viene necesariamente de cache
        const isFromCache = !this.networkStatus.isOnline;
        this.dataFromCache.set(isFromCache);

        // Si está offline y no hay datos cacheados, mostrar mensaje especial
        if (!this.networkStatus.isOnline && trainings.length === 0) {
          this.userData.set({
            streak: '😢 Sin datos disponibles offline',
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
            events: [
              {
                title: '📱 Modo offline',
                description: 'Conéctate a internet para ver tus entrenamientos y sincronizar nuevos datos.',
                type: 'primary'
              },
              {
                title: '🏃‍♂️ ¡Sigue entrenando!',
                description: 'Aunque estés offline, puedes seguir entrenando. Tus datos se sincronizarán cuando tengas conexión.',
                type: 'success'
              }
            ]
          });
          return;
        }

        // Calcular estadísticas de la semana actual
        const stats = this.calculateStats(trainings);

        const streak = this.calculateStreak(trainings);
        const target = this.calculateTarget(stats.totalDistance);

        // Mensaje especial cuando no hay entrenamientos
        let streakMessage = '';
        if (trainings.length === 0) {
          streakMessage = '😢 Aún no tienes entrenamientos esta semana';
        } else {
          streakMessage = `${trainings.length} entrenamientos esta semana`;
        }

        this.userData.set({
          streak: streakMessage,
          target: target,
          stats: stats,
          events: trainings.length === 0 ? [
            {
              title: '🏃‍♂️ ¡Es hora de empezar!',
              description: '¡No te desanimes! Cada gran corredor empezó con su primer paso. Presiona el botón + para registrar tu primer entrenamiento de la semana.',
              type: 'primary'
            },
            {
              title: '💪 Tu momento es ahora',
              description: 'La semana apenas comienza y tienes 7 días llenos de oportunidades para moverte. ¡Tú puedes hacerlo!',
              type: 'success'
            }
          ] : this.userData().events // Mantener eventos normales si hay entrenamientos
        });
      } else {
        console.warn('No user found for training stats, skipping');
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
  } private calculateStreak(trainings: Training[]): number {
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
    } catch (error: unknown) {
      console.error('Error instalando PWA:', error);
      alert('Error al instalar la aplicación. Revisa la consola para más detalles.');
    }
  }
}
