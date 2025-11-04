import {
  Component,
  signal,
  computed,
  viewChild,
  AfterViewInit,
  OnInit,
  inject,
  effect,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration } from 'chart.js';
import { TrainingService, Training, LapData } from '../core/services/training.service';
import { AuthService } from '../core/services/auth.service';
import { NetworkStatusService } from '../core/services/network-status.service';
import { Sidebar } from '../shared/sidebar/sidebar';

interface ChartDataPoint {
  label: string;
  value: number;
}

interface TrainingZones {
  zone1: { min: number; max: number; name: string; description: string };
  zone2: { min: number; max: number; name: string; description: string };
  zone3: { min: number; max: number; name: string; description: string };
  zone4: { min: number; max: number; name: string; description: string };
  zone5: { min: number; max: number; name: string; description: string };
}

@Component({
  selector: 'app-stats',
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './stats.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stats.css'
})
export class Stats {
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private authService = inject(AuthService);
  private networkStatus = inject(NetworkStatusService);
  
  // Window width signals
  windowWidth = signal<number>(0);
  isDesktop = computed(() => this.windowWidth() >= 768);

  // Chart refs
  weeklyChartRef = viewChild<BaseChartDirective>('weeklyChart');
  yearlyChartRef = viewChild<BaseChartDirective>('yearlyChart');
  zonesChartRef = viewChild<BaseChartDirective>('zonesChart');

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

  totalDistance = signal(1234);

  // Effect para manejar window resize
  constructor() {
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

  weeklyChartConfig = computed(() => ({
    type: 'line' as const,
    data: {
      labels: this.weeklyData().map((d) => d.label),
      datasets: [
        {
          label: 'Kilometraje',
          data: this.weeklyData().map((d) => d.value),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.15)',
          fill: true,
          tension: 0.4,
          pointRadius: 6,
          pointBackgroundColor: '#3b82f6',
          pointBorderColor: '#171717',
          pointBorderWidth: 3,
          pointHoverRadius: 8,
          borderWidth: 2.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 20,
          right: 10,
          bottom: 10,
          left: 5,
        },
      },
      plugins: {
        legend: {
          display: false,
        },
        filler: {
          propagate: true,
        },
        tooltip: {
          enabled: true,
          backgroundColor: '#171717',
          titleColor: '#ffffff',
          bodyColor: '#a3a3a3',
          borderColor: '#3b82f6',
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            label: (context: any) => `${context.parsed.y} km`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 18,
          ticks: {
            color: '#737373',
            font: {
              size: 11,
            },
            stepSize: 6,
            callback: (value: string | number) => `${value} km`,
            padding: 8,
          },
          grid: {
            color: '#262626',
            drawBorder: false,
            lineWidth: 1,
          },
          border: {
            display: false,
          },
        },
        x: {
          ticks: {
            color: '#a3a3a3',
            font: {
              size: 12,
            },
            padding: 8,
          },
          grid: {
            display: false,
            drawBorder: false,
          },
          border: {
            display: false,
          },
        },
      },
    },
  }));

  zonesChartConfig = computed(() => {
    const data = this.zonesData();
    const backgroundColors: string[] = [];
    const borderColors: string[] = [];

    // Asignar colores por número de zona, no por posición en array
    data.forEach((zoneData) => {
      const zoneNumber = parseInt(zoneData.label.split(' ')[1]); // Extraer número de zona del label "Zona 1 - ..."
      switch (zoneNumber) {
        case 1:
          backgroundColors.push('rgba(59, 130, 246, 0.8)'); // blue-500
          borderColors.push('#3b82f6');
          break;
        case 2:
          backgroundColors.push('rgba(34, 197, 94, 0.8)'); // green-500
          borderColors.push('#22c55e');
          break;
        case 3:
          backgroundColors.push('rgba(234, 179, 8, 0.8)'); // yellow-500
          borderColors.push('#eab308');
          break;
        case 4:
          backgroundColors.push('rgba(249, 115, 22, 0.8)'); // orange-500
          borderColors.push('#f97316');
          break;
        case 5:
          backgroundColors.push('rgba(239, 68, 68, 0.8)'); // red-500
          borderColors.push('#ef4444');
          break;
      }
    });

    return {
      type: 'doughnut' as const,
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            data: data.map((d) => d.value),
            backgroundColor: backgroundColors,
            borderColor: borderColors,
            borderWidth: 2,
            hoverBorderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom' as const,
            labels: {
              color: '#a3a3a3',
              font: {
                size: 12,
              },
              padding: 15,
              usePointStyle: true,
            },
          },
          tooltip: {
            enabled: true,
            backgroundColor: '#171717',
            titleColor: '#ffffff',
            bodyColor: '#a3a3a3',
            borderColor: '#3b82f6',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context: any) => {
                const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                const percentage = ((context.parsed / total) * 100).toFixed(1);
                return `${context.label}: ${context.parsed} km (${percentage}%)`;
              },
            },
          },
        },
        cutout: '60%', // Hace el gráfico de dona
      },
    };
  });

  yearlyChartConfig = computed(() => {
    const data = this.yearlyData();
    const maxValue = data.length > 0 ? Math.max(...data.map(d => d.value)) : 55;
    const dynamicMax = Math.ceil((maxValue + 10) / 10) * 10; // Round up to nearest 10, add 10
    const stepSize = Math.max(5, Math.ceil(dynamicMax / 10)); // Adaptive step

    return {
      type: 'line' as const,
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: 'Kilometraje',
            data: data.map((d) => d.value),
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.15)',
            fill: true,
            tension: 0.4,
            pointRadius: 6,
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#171717',
            pointBorderWidth: 3,
            pointHoverRadius: 8,
            borderWidth: 2.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: {
            top: 20,
            right: 10,
            bottom: 10,
            left: 5,
          },
        },
        plugins: {
          legend: {
            display: false,
          },
          filler: {
            propagate: true,
          },
          title: {
            display: true,
            text: 'Últimas 12 Semanas',
            color: '#ffffff',
            font: {
              size: 16,
            },
            padding: {
              top: 10,
              bottom: 20,
            },
          },
          tooltip: {
            enabled: true,
            backgroundColor: '#171717',
            titleColor: '#ffffff',
            bodyColor: '#a3a3a3',
            borderColor: '#3b82f6',
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              label: (context: any) => `${context.parsed.y} km`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: dynamicMax,
            ticks: {
              color: '#737373',
              font: {
                size: 11,
              },
              stepSize,
              callback: (value: string | number) => `${value} km`,
              padding: 8,
            },
            grid: {
              color: '#262626',
              drawBorder: false,
              lineWidth: 1,
            },
            border: {
              display: false,
            },
          },
          x: {
            ticks: {
              color: '#a3a3a3',
              font: {
                size: 12,
              },
              padding: 8,
            },
            grid: {
              display: false,
              drawBorder: false,
            },
            border: {
              display: false,
            },
          },
        },
      },
    };
  });

  private initializeComponent() {
    // Suscribirse al estado de conexión
    this.networkStatus.online$.subscribe(isOnline => {
      this.isOffline.set(!isOnline);
    });

    const userId = this.authService.currentUser()?.uid;
    if (!userId) return;

    // Cargar perfil del usuario para verificar zonas
    this.authService.getProfile(userId).then((profile: unknown) => {
      const profileData = profile as Record<string, unknown>;
      this.userProfile.set(profile);
      this.trainingZonesEnabled.set((profileData['trainingZonesEnabled'] as boolean) || false);
      this.userTrainingZones.set((profileData['trainingZones'] as TrainingZones) || null);
    }).catch((error: unknown) => {
      console.error('❌ Error cargando perfil:', error);
    });

    const { startDate, endDate } = this.getCurrentWeekDates();
    this.trainingService.getWeeklyTrainings(userId, startDate, endDate).subscribe(trainings => {
      const data = this.processWeeklyData(trainings, startDate);
      this.weeklyData.set(data);

      // Calcular distribución por zonas si el usuario tiene zonas habilitadas
      if (this.trainingZonesEnabled() && this.userTrainingZones()) {
        const zonesData = this.processZonesData(trainings);
        this.zonesData.set(zonesData);
      }
    });

    this.trainingService.getLast12WeeksTrainings(userId).subscribe(data => {
      this.yearlyData.set(data);
    });
  }



  private getCurrentWeekDates(): { startDate: string; endDate: string } {
    const now = new Date();
    // Asumir zona CDMX, usar fecha local
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek + 1); // Monday of current week
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6); // Sunday of current week

    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const startDate = formatDate(monday);
    const endDate = formatDate(sunday);
    return {
      startDate,
      endDate,
    };
  }

  private processWeeklyData(trainings: Training[], startDate: string): ChartDataPoint[] {
    const dayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const dayMap: { [key: string]: number } = {};
    const start = new Date(startDate);

    // Initialize map with 0 for each day
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dayMap[dateStr] = 0;
    }

    // Sum distances per date
    trainings.forEach(training => {
      const totalKm = training.distance?.total || 0;
      if (dayMap.hasOwnProperty(training.date)) {
        dayMap[training.date] += totalKm;
      }
    });

    // Map to ChartDataPoint
    const result = Object.keys(dayMap).sort().map((date, index) => ({
      label: dayLabels[index],
      value: Math.round(dayMap[date] * 100) / 100, // Round to 2 decimals
    }));

    return result;
  }

  private processZonesData(trainings: Training[]): ChartDataPoint[] {
    if (!this.userTrainingZones()) {
      return [];
    }

    const zonesMap: { [key: number]: number } = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    const userZones = this.userTrainingZones();

    trainings.forEach((training, index) => {
      // Para entrenamientos de pista con datos por vuelta
      if (training.laps && training.laps.length > 0) {
        this.processTrackTraining(training, zonesMap, userZones);
      }
      // Para entrenamientos normales sin laps
      else if (training.averageHeartRate) {
        this.processRegularTraining(training, zonesMap, userZones);
      }
      // Fallback al método anterior (effort-based)
      else {
        const zone = this.estimateZoneFromEffort(training.effort);
        const totalKm = training.distance?.total || 0;
        if (zone >= 1 && zone <= 5 && zonesMap.hasOwnProperty(zone)) {
          zonesMap[zone] += totalKm;
        }
      }
    });

    // Convertir a ChartDataPoint, filtrando zonas con 0 km
    const zoneLabels = {
      1: 'Zona 1 - Recuperación',
      2: 'Zona 2 - Aeróbica Ligera',
      3: 'Zona 3 - Aeróbica Moderada',
      4: 'Zona 4 - Umbral',
      5: 'Zona 5 - Máxima',
    };

    return Object.keys(zonesMap)
      .filter(zone => zonesMap[Number(zone)] > 0)
      .map(zone => ({
        label: zoneLabels[Number(zone) as keyof typeof zoneLabels],
        value: Math.round(zonesMap[Number(zone)] * 100) / 100, // Round to 2 decimals
      }));
  }

  private processTrackTraining(training: Training, zonesMap: { [key: number]: number }, userZones: TrainingZones | null) {
    const totalTrainingDistance = training.distance?.total || 0;
    const totalTrainingTime = training.duration?.totalMinutes || 0;

    // Calcular pace promedio del entrenamiento (min/km)
    const avgPace = totalTrainingDistance > 0 ? totalTrainingTime / totalTrainingDistance : 0;

    // Determinar si usar distancia o tiempo proporcional
    // Si la mayoría de los laps tienen distancia medida, usar distancia proporcional
    let hasDistanceData = false;
    let totalLapsWithDistance = 0;
    let totalLaps = 0;

    training.laps?.forEach((lap: LapData) => {
      totalLaps++;
      if (lap.distanceKm || lap.distanceMeters) {
        totalLapsWithDistance++;
      }
    });

    // Si más del 50% de los laps tienen distancia medida, usar distancia proporcional
    hasDistanceData = totalLaps > 0 && (totalLapsWithDistance / totalLaps) > 0.5;

    if (hasDistanceData) {
      // Usar distancia proporcional (lógica anterior)
      this.processTrackTrainingByDistance(training, zonesMap, userZones, avgPace);
    } else {
      // Usar tiempo proporcional (lógica nueva)
      this.processTrackTrainingByTime(training, zonesMap, userZones, avgPace);
    }
  }

  private processTrackTrainingByDistance(training: Training, zonesMap: { [key: number]: number }, userZones: TrainingZones | null, avgPace: number) {
    // Solo sumar las distancias que están explícitamente medidas
    // NO usar distancia total del entrenamiento ni distribuciones proporcionales

    // Procesar calentamiento
    if (training.warmupHeartRate && training.warmupDistance) {
      const warmupZone = this.getZoneFromHeartRate(training.warmupHeartRate, userZones);
      const warmupKm = training.warmupDistance / 1000;
      zonesMap[warmupZone] += warmupKm;
    }

    // Procesar cada vuelta
    training.laps?.forEach((lap: LapData, lapIndex: number) => {
      if (lap.type === 'carrera' && lap.heartRate) {
        const zone = this.getZoneFromHeartRate(lap.heartRate, userZones);

        let lapDistanceKm = 0;
        if (lap.distanceKm) {
          lapDistanceKm = lap.distanceKm;
        } else if (lap.distanceMeters) {
          lapDistanceKm = lap.distanceMeters / 1000;
        }

        if (lapDistanceKm > 0) {
          zonesMap[zone] += lapDistanceKm;
        }
      }
      else if (lap.type === 'descanso' && lap.restType === 'distancia') {
        // Para descansos por distancia, usar la zona basada en HR si existe
        let restZone = 1; // Default zona 1
        if (lap.heartRate) {
          restZone = this.getZoneFromHeartRate(lap.heartRate, userZones);
        }

        let restDistance = 0;
        if (lap.distanceKm) {
          restDistance = lap.distanceKm;
        } else if (lap.distanceMeters) {
          restDistance = lap.distanceMeters / 1000;
        }

        if (restDistance > 0) {
          zonesMap[restZone] += restDistance;
        }
      }
      else if (lap.type === 'descanso' && lap.restType === 'tiempo') {
        // NO se incluye en el cálculo, como pidió el usuario
      }
    });

    // Procesar enfriamiento
    if (training.cooldownHeartRate && training.cooldownDistance) {
      const cooldownZone = this.getZoneFromHeartRate(training.cooldownHeartRate, userZones);
      const cooldownKm = training.cooldownDistance / 1000;
      zonesMap[cooldownZone] += cooldownKm;
    }
  }

  private processTrackTrainingByTime(training: Training, zonesMap: { [key: number]: number }, userZones: TrainingZones | null, avgPace: number) {
    // Función helper para convertir tiempo string a minutos
    const timeStringToMinutes = (timeString: string): number => {
      if (!timeString || typeof timeString !== 'string' || !timeString.includes(':')) return 0;
      const parts = timeString.split(':');
      if (parts.length === 3) {
        const hours = parseInt(parts[0]) || 0;
        const minutes = parseInt(parts[1]) || 0;
        const seconds = parseInt(parts[2]) || 0;
        return hours * 60 + minutes + seconds / 60;
      } else if (parts.length === 2) {
        const minutes = parseInt(parts[0]) || 0;
        const seconds = parseInt(parts[1]) || 0;
        return minutes + seconds / 60;
      }
      return 0;
    };

    // Calcular velocidad promedio (km/min) para convertir tiempo a distancia
    const avgSpeedKmh = avgPace > 0 ? 60 / avgPace : 0; // km/h
    const avgSpeedKmm = avgSpeedKmh / 60; // km/min

    // Procesar calentamiento
    if (training.warmupHeartRate && training.warmupTime) {
      const warmupZone = this.getZoneFromHeartRate(training.warmupHeartRate, userZones);
      const warmupDistance = training.warmupTime * avgSpeedKmm;
      zonesMap[warmupZone] += warmupDistance;
    }

    // Procesar cada vuelta
    training.laps?.forEach((lap: LapData, lapIndex: number) => {
      if (lap.type === 'carrera' && lap.heartRate && lap.time) {
        const zone = this.getZoneFromHeartRate(lap.heartRate, userZones);
        const lapTime = timeStringToMinutes(lap.time);
        const lapDistance = lapTime * avgSpeedKmm;
        zonesMap[zone] += lapDistance;
      }
      else if (lap.type === 'descanso' && lap.restType === 'distancia') {
        // Para descansos por distancia, usar la zona basada en HR si existe
        let restZone = 1; // Default zona 1
        if (lap.heartRate) {
          restZone = this.getZoneFromHeartRate(lap.heartRate, userZones);
        }

        let restDistance = 0;
        if (lap.distanceKm) {
          restDistance = lap.distanceKm;
        } else if (lap.distanceMeters) {
          restDistance = lap.distanceMeters / 1000;
        }

        if (restDistance > 0) {
          zonesMap[restZone] += restDistance;
        }
      }
      else if (lap.type === 'descanso' && lap.restType === 'tiempo') {
        // NO se incluye en el cálculo, como pidió el usuario
      }
    });

    // Procesar enfriamiento
    if (training.cooldownHeartRate && training.cooldownTime) {
      const cooldownZone = this.getZoneFromHeartRate(training.cooldownHeartRate, userZones);
      const cooldownDistance = training.cooldownTime * avgSpeedKmm;
      zonesMap[cooldownZone] += cooldownDistance;
    }
  }

  private processRegularTraining(training: Training, zonesMap: { [key: number]: number }, userZones: TrainingZones | null) {
    // Para entrenamientos normales, usar averageHeartRate y TODA la distancia del entrenamiento
    const zone = this.getZoneFromHeartRate(training.averageHeartRate, userZones);

    const totalKm = training.distance?.total || 0;

    if (zone >= 1 && zone <= 5 && zonesMap.hasOwnProperty(zone)) {
      zonesMap[zone] += totalKm;
    }
  }

  private getZoneFromHeartRate(heartRate: number | undefined, userZones: TrainingZones | null): number {
    if (!heartRate || !userZones) {
      return 1; // Default zone
    }
    
    // userZones structure: { zone1: {min, max, name, description}, zone2: {...}, ... }
    if (heartRate >= userZones.zone1.min && heartRate <= userZones.zone1.max) {
      return 1;
    }
    if (heartRate >= userZones.zone2.min && heartRate <= userZones.zone2.max) {
      return 2;
    }
    if (heartRate >= userZones.zone3.min && heartRate <= userZones.zone3.max) {
      return 3;
    }
    if (heartRate >= userZones.zone4.min && heartRate <= userZones.zone4.max) {
      return 4;
    }
    if (heartRate >= userZones.zone5.min && heartRate <= userZones.zone5.max) {
      return 5;
    }

    return 1; // Default to zone 1 if not in any range
  }

  private estimateZoneFromEffort(effort: number): number {
    // Estimar zona basada en el nivel de esfuerzo (1-10)
    // Esto es una aproximación hasta que se implemente el campo zone en los entrenamientos
    if (effort <= 2) return 1;
    if (effort <= 4) return 2;
    if (effort <= 6) return 3;
    if (effort <= 8) return 4;
    return 5;
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }



  goToTrainingHistory(): void {
    this.router.navigate(['/training-history']);
  }

  goToProfile(): void {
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
}
