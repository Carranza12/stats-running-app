import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  viewChild,
  AfterViewInit,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration } from 'chart.js';
import { TrainingService } from '../services/training.service';
import { AuthService } from '../services/auth.service';

interface ChartDataPoint {
  label: string;
  value: number;
}

@Component({
  selector: 'app-stats',
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './stats.html',
  styleUrl: './stats.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stats implements AfterViewInit, OnInit {
  private router = inject(Router);
  private trainingService = inject(TrainingService);
  private authService = inject(AuthService);
  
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
  userTrainingZones = signal<any>(null);

  totalDistance = signal(1234);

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

  ngAfterViewInit(): void {
    // Chart.js se inicializa automáticamente con ng2-charts
  }

  ngOnInit(): void {
    const userId = this.authService.currentUser()?.uid;
    console.log('userId:', userId);
    if (!userId) return;

    // Cargar perfil del usuario para verificar zonas
    this.authService.getProfile(userId).then(profile => {
      console.log('👤 Perfil del usuario cargado:', profile);
      this.userProfile.set(profile);
      this.trainingZonesEnabled.set(profile['trainingZonesEnabled'] || false);
      this.userTrainingZones.set(profile['trainingZones'] || null);

      console.log('🏃 Zonas de entrenamiento habilitadas:', this.trainingZonesEnabled());
      if (this.userTrainingZones()) {
        console.log('📊 Zonas de entrenamiento del usuario:');
        const zones = this.userTrainingZones();
        console.log(`   Zona 1 (${zones.zone1.name}): ${zones.zone1.min}-${zones.zone1.max} bpm - ${zones.zone1.description}`);
        console.log(`   Zona 2 (${zones.zone2.name}): ${zones.zone2.min}-${zones.zone2.max} bpm - ${zones.zone2.description}`);
        console.log(`   Zona 3 (${zones.zone3.name}): ${zones.zone3.min}-${zones.zone3.max} bpm - ${zones.zone3.description}`);
        console.log(`   Zona 4 (${zones.zone4.name}): ${zones.zone4.min}-${zones.zone4.max} bpm - ${zones.zone4.description}`);
        console.log(`   Zona 5 (${zones.zone5.name}): ${zones.zone5.min}-${zones.zone5.max} bpm - ${zones.zone5.description}`);
      } else {
        console.log('⚠️  Usuario no tiene zonas de entrenamiento configuradas');
      }
    }).catch(error => {
      console.error('❌ Error cargando perfil:', error);
    });

    const { startDate, endDate } = this.getCurrentWeekDates();
    console.log('📊 STATS - Calculando estadísticas de la SEMANA ACTUAL');
    console.log('Fecha inicio (lunes de esta semana):', startDate);
    console.log('Fecha fin (domingo de esta semana):', endDate);
    this.trainingService.getWeeklyTrainings(userId, startDate, endDate).subscribe(trainings => {
      console.log('🏃 Entrenamientos obtenidos para stats (semana actual):', trainings.length);
      console.log('Lista de entrenamientos de la semana:', trainings);
      const data = this.processWeeklyData(trainings, startDate);
      console.log('📈 Datos semanales procesados:', data);
      this.weeklyData.set(data);

      // Calcular distribución por zonas si el usuario tiene zonas habilitadas
      if (this.trainingZonesEnabled() && this.userTrainingZones()) {
        console.log('🚀 Iniciando cálculo de distribución por zonas...');
        console.log('Entrenamientos a procesar para zonas:', trainings.length);
        const zonesData = this.processZonesData(trainings);
        console.log('📈 Datos finales de zonas calculados:', zonesData);
        this.zonesData.set(zonesData);
      } else {
        console.log('⏭️  Saltando cálculo de zonas - usuario no tiene zonas habilitadas o configuradas');
      }
    });

    console.log('Cargando datos anuales...');
    this.trainingService.getLast12WeeksTrainings(userId).subscribe(data => {
      console.log('Datos anuales:', data);
      this.yearlyData.set(data);
    });
  }

  private getCurrentWeekDates(): { startDate: string; endDate: string } {
    const now = new Date();
    console.log('Fecha actual (now):', now);
    console.log('Fecha actual toISOString:', now.toISOString());
    // Asumir zona CDMX, usar fecha local
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    console.log('Día de la semana (dayOfWeek):', dayOfWeek);
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek + 1); // Monday of current week
    console.log('Lunes calculado (monday):', monday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6); // Sunday of current week
    console.log('Domingo calculado (sunday):', sunday);

    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const startDate = formatDate(monday);
    const endDate = formatDate(sunday);
    console.log('startDate:', startDate, 'endDate:', endDate);
    return {
      startDate,
      endDate,
    };
  }

  private processWeeklyData(trainings: any[], startDate: string): ChartDataPoint[] {
    console.log('📅 Procesando datos semanales...');
    console.log('Entrenamientos de la semana:', trainings.length);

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

    console.log('Mapa de días inicializado:', dayMap);

    // Sum distances per date
    let totalWeeklyDistance = 0;
    trainings.forEach(training => {
      const totalKm = training.distance?.total || 0;
      console.log(`   Entrenamiento ${training.date}: ${totalKm}km`);
      if (dayMap.hasOwnProperty(training.date)) {
        dayMap[training.date] += totalKm;
        totalWeeklyDistance += totalKm;
        console.log(`   ✅ Agregado a ${training.date}: acumulado ${dayMap[training.date]}km`);
      } else {
        console.log(`   ⚠️  Fecha ${training.date} no está en la semana actual`);
      }
    });

    console.log('📊 Total semanal calculado:', totalWeeklyDistance, 'km');
    console.log('Distribución por día:', dayMap);

    // Map to ChartDataPoint
    const result = Object.keys(dayMap).sort().map((date, index) => ({
      label: dayLabels[index],
      value: Math.round(dayMap[date] * 100) / 100, // Round to 2 decimals
    }));

    console.log('Resultado final para gráfico:', result);
    return result;
  }

  private processZonesData(trainings: any[]): ChartDataPoint[] {
    console.log('=== PROCESANDO DATOS DE ZONAS ===');
    console.log('Número total de entrenamientos:', trainings.length);
    console.log('Entrenamientos recibidos:', trainings);

    if (!this.userTrainingZones()) {
      console.log('❌ No hay zonas de entrenamiento configuradas para el usuario');
      return [];
    }

    console.log('✅ Zonas de usuario encontradas:', this.userTrainingZones());

    const zonesMap: { [key: number]: number } = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    const userZones = this.userTrainingZones();

    trainings.forEach((training, index) => {
      console.log(`\n--- Procesando entrenamiento ${index + 1}/${trainings.length} ---`);
      console.log('Datos del entrenamiento:', {
        id: training.id,
        date: training.date,
        type: training.type,
        title: training.title,
        distance: training.distance,
        averageHeartRate: training.averageHeartRate,
        hasLaps: !!training.laps,
        lapsCount: training.laps?.length || 0,
        warmupHeartRate: training.warmupHeartRate,
        cooldownHeartRate: training.cooldownHeartRate
      });

      // Para entrenamientos de pista con datos por vuelta
      if (training.laps && training.laps.length > 0) {
        console.log('🏃 Entrenamiento de pista detectado - procesando por vueltas');
        this.processTrackTraining(training, zonesMap, userZones);
      }
      // Para entrenamientos normales sin laps
      else if (training.averageHeartRate) {
        console.log('🏃 Entrenamiento normal - usando averageHeartRate');
        this.processRegularTraining(training, zonesMap, userZones);
      }
      // Fallback al método anterior (effort-based)
      else {
        console.log('⚠️  Entrenamiento sin datos de HR - usando método de esfuerzo');
        const zone = this.estimateZoneFromEffort(training.effort);
        const totalKm = training.distance?.total || 0;
        console.log(`   Zona estimada por esfuerzo (${training.effort}/10): ${zone}, Distancia: ${totalKm}km`);
        if (zone >= 1 && zone <= 5 && zonesMap.hasOwnProperty(zone)) {
          zonesMap[zone] += totalKm;
          console.log(`   ✅ Agregado ${totalKm}km a zona ${zone}`);
        }
      }
    });

    console.log('\n=== RESULTADO FINAL DE ZONAS ===');
    console.log('Mapa de zonas acumulado:', zonesMap);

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

  private processTrackTraining(training: any, zonesMap: { [key: number]: number }, userZones: any) {
    console.log('   📊 Procesando entrenamiento de pista...');
    console.log('   Zonas del usuario:', userZones);

    const totalTrainingDistance = training.distance?.total || 0;
    const totalTrainingTime = training.duration?.totalMinutes || 0;
    console.log(`   Distancia total del entrenamiento: ${totalTrainingDistance}km`);
    console.log(`   Tiempo total del entrenamiento: ${totalTrainingTime} minutos`);

    // Calcular pace promedio del entrenamiento (min/km)
    const avgPace = totalTrainingDistance > 0 ? totalTrainingTime / totalTrainingDistance : 0;
    console.log(`   Pace promedio del entrenamiento: ${avgPace.toFixed(2)} min/km`);

    // Determinar si usar distancia o tiempo proporcional
    // Si la mayoría de los laps tienen distancia medida, usar distancia proporcional
    let hasDistanceData = false;
    let totalLapsWithDistance = 0;
    let totalLaps = 0;

    training.laps?.forEach((lap: any) => {
      totalLaps++;
      if (lap.distanceKm || lap.distanceMeters) {
        totalLapsWithDistance++;
      }
    });

    // Si más del 50% de los laps tienen distancia medida, usar distancia proporcional
    hasDistanceData = totalLaps > 0 && (totalLapsWithDistance / totalLaps) > 0.5;
    console.log(`   Laps totales: ${totalLaps}, Laps con distancia: ${totalLapsWithDistance}`);
    console.log(`   Usar distancia proporcional: ${hasDistanceData}`);

    if (hasDistanceData) {
      // Usar distancia proporcional (lógica anterior)
      console.log('   🎯 Usando cálculo por DISTANCIA proporcional');
      this.processTrackTrainingByDistance(training, zonesMap, userZones, avgPace);
    } else {
      // Usar tiempo proporcional (lógica nueva)
      console.log('   ⏱️  Usando cálculo por TIEMPO proporcional');
      this.processTrackTrainingByTime(training, zonesMap, userZones, avgPace);
    }
  }

  private processTrackTrainingByDistance(training: any, zonesMap: { [key: number]: number }, userZones: any, avgPace: number) {
    console.log('   📏 Procesando por distancia medida REAL...');

    // Solo sumar las distancias que están explícitamente medidas
    // NO usar distancia total del entrenamiento ni distribuciones proporcionales

    // Procesar calentamiento
    if (training.warmupHeartRate && training.warmupDistance) {
      console.log('   🔥 Procesando calentamiento:');
      console.log(`      HR: ${training.warmupHeartRate} bpm, Distancia: ${training.warmupDistance}m`);
      const warmupZone = this.getZoneFromHeartRate(training.warmupHeartRate, userZones);
      console.log(`      Zona calculada: ${warmupZone}`);
      const warmupKm = training.warmupDistance / 1000;
      console.log(`      Distancia medida: ${warmupKm}km`);
      zonesMap[warmupZone] += warmupKm;
      console.log(`      ✅ Agregado ${warmupKm}km a zona ${warmupZone}`);
    }

    // Procesar cada vuelta
    training.laps?.forEach((lap: any, lapIndex: number) => {
      console.log(`      Vuelta ${lapIndex + 1}:`, lap);

      if (lap.type === 'carrera' && lap.heartRate) {
        console.log(`         Tipo: ${lap.type}, HR: ${lap.heartRate} bpm`);
        const zone = this.getZoneFromHeartRate(lap.heartRate, userZones);
        console.log(`         Zona calculada: ${zone}`);

        let lapDistanceKm = 0;
        if (lap.distanceKm) {
          lapDistanceKm = lap.distanceKm;
          console.log(`         Distancia medida (km): ${lapDistanceKm}`);
        } else if (lap.distanceMeters) {
          lapDistanceKm = lap.distanceMeters / 1000;
          console.log(`         Distancia medida (m): ${lap.distanceMeters} → ${lapDistanceKm}km`);
        }

        if (lapDistanceKm > 0) {
          zonesMap[zone] += lapDistanceKm;
          console.log(`         ✅ Agregado ${lapDistanceKm}km a zona ${zone}`);
        }
      }
      else if (lap.type === 'descanso' && lap.restType === 'distancia') {
        console.log(`         Tipo: ${lap.type} (${lap.restType}) - procesando como zona 1`);
        // Para descansos por distancia, usar la zona basada en HR si existe
        let restZone = 1; // Default zona 1
        if (lap.heartRate) {
          restZone = this.getZoneFromHeartRate(lap.heartRate, userZones);
          console.log(`         HR: ${lap.heartRate} bpm, Zona calculada: ${restZone}`);
        } else {
          console.log(`         Sin HR específico, usando zona 1 (recuperación)`);
        }

        let restDistance = 0;
        if (lap.distanceKm) {
          restDistance = lap.distanceKm;
        } else if (lap.distanceMeters) {
          restDistance = lap.distanceMeters / 1000;
        }

        if (restDistance > 0) {
          zonesMap[restZone] += restDistance;
          console.log(`         ✅ Agregado ${restDistance}km a zona ${restZone}`);
        }
      }
      else if (lap.type === 'descanso' && lap.restType === 'tiempo') {
        console.log(`         ⚠️  Descanso por TIEMPO ignorado - no tiene distancia medida`);
        // NO se incluye en el cálculo, como pidió el usuario
      }
    });

    // Procesar enfriamiento
    if (training.cooldownHeartRate && training.cooldownDistance) {
      console.log('   ❄️  Procesando enfriamiento:');
      console.log(`      HR: ${training.cooldownHeartRate} bpm, Distancia: ${training.cooldownDistance}m`);
      const cooldownZone = this.getZoneFromHeartRate(training.cooldownHeartRate, userZones);
      console.log(`      Zona calculada: ${cooldownZone}`);
      const cooldownKm = training.cooldownDistance / 1000;
      console.log(`      Distancia medida: ${cooldownKm}km`);
      zonesMap[cooldownZone] += cooldownKm;
      console.log(`      ✅ Agregado ${cooldownKm}km a zona ${cooldownZone}`);
    }

    console.log('   📈 Estado final del mapa de zonas (solo distancias medidas):', zonesMap);
  }

  private processTrackTrainingByTime(training: any, zonesMap: { [key: number]: number }, userZones: any, avgPace: number) {
    console.log('   ⏱️  Procesando por tiempo - calculando distancias reales...');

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
    console.log(`   Velocidad promedio: ${avgSpeedKmh.toFixed(2)} km/h (${avgSpeedKmm.toFixed(3)} km/min)`);

    // Procesar calentamiento
    if (training.warmupHeartRate && training.warmupTime) {
      console.log('   🔥 Procesando calentamiento:');
      console.log(`      HR: ${training.warmupHeartRate} bpm, Tiempo: ${training.warmupTime}`);
      const warmupZone = this.getZoneFromHeartRate(training.warmupHeartRate, userZones);
      console.log(`      Zona calculada: ${warmupZone}`);
      const warmupTime = timeStringToMinutes(training.warmupTime);
      const warmupDistance = warmupTime * avgSpeedKmm;
      console.log(`      Tiempo: ${warmupTime} min → Distancia calculada: ${warmupDistance.toFixed(2)}km`);
      zonesMap[warmupZone] += warmupDistance;
      console.log(`      ✅ Agregado ${warmupDistance.toFixed(2)}km a zona ${warmupZone}`);
    }

    // Procesar cada vuelta
    training.laps?.forEach((lap: any, lapIndex: number) => {
      console.log(`      Vuelta ${lapIndex + 1}:`, lap);

      if (lap.type === 'carrera' && lap.heartRate && lap.time) {
        console.log(`         Tipo: ${lap.type}, HR: ${lap.heartRate} bpm, Tiempo: ${lap.time}`);
        const zone = this.getZoneFromHeartRate(lap.heartRate, userZones);
        console.log(`         Zona calculada: ${zone}`);
        const lapTime = timeStringToMinutes(lap.time);
        const lapDistance = lapTime * avgSpeedKmm;
        console.log(`         Tiempo: ${lapTime} min → Distancia calculada: ${lapDistance.toFixed(2)}km`);
        zonesMap[zone] += lapDistance;
        console.log(`         ✅ Agregado ${lapDistance.toFixed(2)}km a zona ${zone}`);
      }
      else if (lap.type === 'descanso' && lap.restType === 'distancia') {
        console.log(`         Tipo: ${lap.type} (${lap.restType}) - procesando como zona 1`);
        // Para descansos por distancia, usar la zona basada en HR si existe
        let restZone = 1; // Default zona 1
        if (lap.heartRate) {
          restZone = this.getZoneFromHeartRate(lap.heartRate, userZones);
          console.log(`         HR: ${lap.heartRate} bpm, Zona calculada: ${restZone}`);
        } else {
          console.log(`         Sin HR específico, usando zona 1 (recuperación)`);
        }

        let restDistance = 0;
        if (lap.distanceKm) {
          restDistance = lap.distanceKm;
        } else if (lap.distanceMeters) {
          restDistance = lap.distanceMeters / 1000;
        }

        if (restDistance > 0) {
          zonesMap[restZone] += restDistance;
          console.log(`         ✅ Agregado ${restDistance}km a zona ${restZone}`);
        }
      }
      else if (lap.type === 'descanso' && lap.restType === 'tiempo') {
        console.log(`         ⚠️  Descanso por TIEMPO ignorado - no tiene distancia medida`);
        // NO se incluye en el cálculo, como pidió el usuario
      }
    });

    // Procesar enfriamiento
    if (training.cooldownHeartRate && training.cooldownTime) {
      console.log('   ❄️  Procesando enfriamiento:');
      console.log(`      HR: ${training.cooldownHeartRate} bpm, Tiempo: ${training.cooldownTime}`);
      const cooldownZone = this.getZoneFromHeartRate(training.cooldownHeartRate, userZones);
      console.log(`      Zona calculada: ${cooldownZone}`);
      const cooldownTime = timeStringToMinutes(training.cooldownTime);
      const cooldownDistance = cooldownTime * avgSpeedKmm;
      console.log(`      Tiempo: ${cooldownTime} min → Distancia calculada: ${cooldownDistance.toFixed(2)}km`);
      zonesMap[cooldownZone] += cooldownDistance;
      console.log(`      ✅ Agregado ${cooldownDistance.toFixed(2)}km a zona ${cooldownZone}`);
    }

    console.log('   📈 Estado final del mapa de zonas (distancias calculadas de tiempo):', zonesMap);
  }

  private processRegularTraining(training: any, zonesMap: { [key: number]: number }, userZones: any) {
    console.log('   🏃 Procesando entrenamiento normal (sin vueltas):');
    console.log('   Zonas del usuario:', userZones);

    // Para entrenamientos normales, usar averageHeartRate y TODA la distancia del entrenamiento
    console.log(`      HR promedio: ${training.averageHeartRate} bpm`);
    const zone = this.getZoneFromHeartRate(training.averageHeartRate, userZones);
    console.log(`      Zona calculada: ${zone}`);

    const totalKm = training.distance?.total || 0;
    console.log(`      Distancia total: ${totalKm}km`);

    if (zone >= 1 && zone <= 5 && zonesMap.hasOwnProperty(zone)) {
      zonesMap[zone] += totalKm;
      console.log(`      ✅ Agregado ${totalKm}km a zona ${zone}`);
    } else {
      console.log(`      ❌ Datos inválidos - Zona: ${zone}, Distancia: ${totalKm}km`);
    }

    console.log('   📈 Estado actual del mapa de zonas:', zonesMap);
  }

  private getZoneFromHeartRate(heartRate: number, userZones: any): number {
    console.log(`         🔍 Determinando zona para HR: ${heartRate} bpm`);
    console.log('         Rangos de zonas del usuario:');
    console.log(`            Zona 1: ${userZones.zone1.min}-${userZones.zone1.max} bpm (${userZones.zone1.name})`);
    console.log(`            Zona 2: ${userZones.zone2.min}-${userZones.zone2.max} bpm (${userZones.zone2.name})`);
    console.log(`            Zona 3: ${userZones.zone3.min}-${userZones.zone3.max} bpm (${userZones.zone3.name})`);
    console.log(`            Zona 4: ${userZones.zone4.min}-${userZones.zone4.max} bpm (${userZones.zone4.name})`);
    console.log(`            Zona 5: ${userZones.zone5.min}-${userZones.zone5.max} bpm (${userZones.zone5.name})`);

    // userZones structure: { zone1: {min, max, name, description}, zone2: {...}, ... }
    if (heartRate >= userZones.zone1.min && heartRate <= userZones.zone1.max) {
      console.log('         ✅ Coincide con Zona 1');
      return 1;
    }
    if (heartRate >= userZones.zone2.min && heartRate <= userZones.zone2.max) {
      console.log('         ✅ Coincide con Zona 2');
      return 2;
    }
    if (heartRate >= userZones.zone3.min && heartRate <= userZones.zone3.max) {
      console.log('         ✅ Coincide con Zona 3');
      return 3;
    }
    if (heartRate >= userZones.zone4.min && heartRate <= userZones.zone4.max) {
      console.log('         ✅ Coincide con Zona 4');
      return 4;
    }
    if (heartRate >= userZones.zone5.min && heartRate <= userZones.zone5.max) {
      console.log('         ✅ Coincide con Zona 5');
      return 5;
    }

    console.log('         ⚠️  HR no coincide con ninguna zona, usando Zona 1 por defecto');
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
}
