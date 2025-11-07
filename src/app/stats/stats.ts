import {
  Component,
  signal,
  computed,
  inject,
  effect,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TrainingService } from '../core/services/training.service';
import { AuthService } from '../core/services/auth.service';
import { NetworkStatusService } from '../core/services/network-status.service';
import { PageHeaderService } from '../core/services/page-header.service';
import { OfflineBannerComponent } from '../shared/offline-banner/offline-banner';
import { ZonesChartComponent } from './zones-chart/zones-chart.component';
import { WeeklyChartComponent } from './weekly-chart/weekly-chart.component';
import { YearlyChartComponent } from './yearly-chart/yearly-chart.component';
import { StatsProcessorService } from './services';
import type { ChartDataPoint, TrainingZones } from './services';
import { StatsSkeletonComponent } from '../shared/stats-skeleton';

@Component({
  selector: 'app-stats',
  imports: [
    CommonModule, 
    OfflineBannerComponent,
    ZonesChartComponent,
    WeeklyChartComponent,
    YearlyChartComponent,
    StatsSkeletonComponent
  ],
  templateUrl: './stats.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stats.css'
})
export class Stats {
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private authService = inject(AuthService);
  private networkStatus = inject(NetworkStatusService);
  private statsProcessor = inject(StatsProcessorService);
  private pageHeaderService = inject(PageHeaderService);

  // Window width signals
  windowWidth = signal<number>(0);
  isDesktop = computed(() => this.windowWidth() >= 768);

  // Datos para el gráfico semanal (por día) - ahora dinámico
  weeklyData = signal<ChartDataPoint[]>([]);

  // Datos para el gráfico anual (últimas 12 semanas) - ahora dinámico
  yearlyData = signal<ChartDataPoint[]>([]);

  // Datos para el gráfico de zonas
  zonesData = signal<ChartDataPoint[]>([]);

  // Información del perfil del usuario
  userProfile = signal<any>(null);
  trainingZonesEnabled = signal<boolean>(false);
  userTrainingZones = signal<TrainingZones | null>(null);

  // Estado de conexión
  isOffline = signal<boolean>(false);
  isLoadingData = signal<boolean>(true);

  totalDistance = signal(1234);

  // Effect para manejar window resize
  constructor() {
    // Configurar el header de la página
    this.pageHeaderService.setHeader({
      title: 'Estadísticas de Kilometraje',
      subtitle: 'Análisis detallado de tu progreso como corredor',
      showBackButton: true
    });

    effect(() => {
      const updateWindowWidth = () => {
        if (typeof window !== 'undefined') {
          this.windowWidth.set(window.innerWidth);
        } else {
          this.windowWidth.set(0); // Default for SSR
        }
      };

      // Initialize window width
      updateWindowWidth();

      // Handle window resize
      const resizeHandler = () => updateWindowWidth();
      window.addEventListener('resize', resizeHandler);

      return () => window.removeEventListener('resize', resizeHandler);
    });

    // Initialize component
    this.initializeComponent();
  }

  private initializeComponent() {
    // Suscribirse al estado de conexión
    this.networkStatus.online$.subscribe(isOnline => {
      this.isOffline.set(!isOnline);
    });

    const userId = this.authService.currentUser()?.uid;
    if (!userId) return;

    // Cargar perfil del usuario para verificar zonas
    this.authService.getProfile(userId).then((profile: unknown) => {
      console.log("__profile__", profile);
      const profileData = profile as Record<string, unknown>;
      this.userProfile.set(profile);
      this.trainingZonesEnabled.set((profileData['trainingZonesEnabled'] as boolean) || false);
      console.log("💪 Zonas de entrenamiento habilitadas:", this.trainingZonesEnabled());
      this.userTrainingZones.set((profileData['trainingZones'] as TrainingZones) || null);
    }).catch((error: unknown) => {
      console.error('❌ Error cargando perfil:', error);
    });

    const { startDate, endDate } = this.statsProcessor.getCurrentWeekDates();
    this.trainingService.getWeeklyTrainings(userId, startDate, endDate).subscribe(trainings => {
      const data = this.statsProcessor.processWeeklyData(trainings, startDate);
      this.weeklyData.set(data);

      // Calcular distribución por zonas si el usuario tiene zonas habilitadas
      if (this.trainingZonesEnabled() && this.userTrainingZones()) {
        const zonesData = this.statsProcessor.processZonesData(trainings, this.userTrainingZones());
        this.zonesData.set(zonesData);
        console.log("📊 Datos de zonas calculados:", this.zonesData());
      }
      this.isLoadingData.set(false);
    });

    this.trainingService.getLast12WeeksTrainings(userId).subscribe(data => {
      this.yearlyData.set(data);
    });
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  async logout() {
    try {
      await this.authService.logout();
      await this.router.navigate(['/login']);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  }
}
