import { Injectable } from '@angular/core';
import { Training, LapData } from '../../core/services/training.service';

export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface TrainingZones {
  zone1: { min: number; max: number; name: string; description: string };
  zone2: { min: number; max: number; name: string; description: string };
  zone3: { min: number; max: number; name: string; description: string };
  zone4: { min: number; max: number; name: string; description: string };
  zone5: { min: number; max: number; name: string; description: string };
}

@Injectable({
  providedIn: 'root'
})
export class StatsProcessorService {
  
  /**
   * Calcula las fechas de inicio y fin de la semana actual
   */
  getCurrentWeekDates(): { startDate: string; endDate: string } {
    const now = new Date();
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

    return {
      startDate: formatDate(monday),
      endDate: formatDate(sunday),
    };
  }

  /**
   * Procesa datos de entrenamientos para el gráfico semanal (por día)
   */
  processWeeklyData(trainings: Training[], startDate: string): ChartDataPoint[] {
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
    return Object.keys(dayMap).sort().map((date, index) => ({
      label: dayLabels[index],
      value: Math.round(dayMap[date] * 100) / 100,
    }));
  }

  /**
   * Procesa datos de entrenamientos para el gráfico de distribución por zonas
   */
  processZonesData(trainings: Training[], userZones: TrainingZones | null): ChartDataPoint[] {
    if (!userZones) {
      return [];
    }

    const zonesMap: { [key: number]: number } = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    trainings.forEach((training) => {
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
        value: Math.round(zonesMap[Number(zone)] * 100) / 100,
      }));
  }

  /**
   * Procesa un entrenamiento de pista con laps
   */
  private processTrackTraining(
    training: Training,
    zonesMap: { [key: number]: number },
    userZones: TrainingZones
  ): void {
    const totalTrainingDistance = training.distance?.total || 0;
    const totalTrainingTime = training.duration?.totalMinutes || 0;

    // Calcular pace promedio del entrenamiento (min/km)
    const avgPace = totalTrainingDistance > 0 ? totalTrainingTime / totalTrainingDistance : 0;

    // Determinar si usar distancia o tiempo proporcional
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
      this.processTrackTrainingByDistance(training, zonesMap, userZones, avgPace);
    } else {
      this.processTrackTrainingByTime(training, zonesMap, userZones, avgPace);
    }
  }

  /**
   * Procesa un entrenamiento de pista usando distancias medidas
   */
  private processTrackTrainingByDistance(
    training: Training,
    zonesMap: { [key: number]: number },
    userZones: TrainingZones,
    avgPace: number
  ): void {
    // Procesar calentamiento
    if (training.warmupHeartRate && training.warmupDistance) {
      const warmupZone = this.getZoneFromHeartRate(training.warmupHeartRate, userZones);
      const warmupKm = training.warmupDistance / 1000;
      zonesMap[warmupZone] += warmupKm;
    }

    // Procesar cada vuelta
    training.laps?.forEach((lap: LapData) => {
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
      } else if (lap.type === 'descanso' && lap.restType === 'distancia') {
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
      // Descansos por tiempo NO se incluyen en el cálculo
    });

    // Procesar enfriamiento
    if (training.cooldownHeartRate && training.cooldownDistance) {
      const cooldownZone = this.getZoneFromHeartRate(training.cooldownHeartRate, userZones);
      const cooldownKm = training.cooldownDistance / 1000;
      zonesMap[cooldownZone] += cooldownKm;
    }
  }

  /**
   * Procesa un entrenamiento de pista usando tiempos convertidos a distancia
   */
  private processTrackTrainingByTime(
    training: Training,
    zonesMap: { [key: number]: number },
    userZones: TrainingZones,
    avgPace: number
  ): void {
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
    training.laps?.forEach((lap: LapData) => {
      if (lap.type === 'carrera' && lap.heartRate && lap.time) {
        const zone = this.getZoneFromHeartRate(lap.heartRate, userZones);
        const lapTime = this.timeStringToMinutes(lap.time);
        const lapDistance = lapTime * avgSpeedKmm;
        zonesMap[zone] += lapDistance;
      } else if (lap.type === 'descanso' && lap.restType === 'distancia') {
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
      // Descansos por tiempo NO se incluyen en el cálculo
    });

    // Procesar enfriamiento
    if (training.cooldownHeartRate && training.cooldownTime) {
      const cooldownZone = this.getZoneFromHeartRate(training.cooldownHeartRate, userZones);
      const cooldownDistance = training.cooldownTime * avgSpeedKmm;
      zonesMap[cooldownZone] += cooldownDistance;
    }
  }

  /**
   * Procesa un entrenamiento regular (sin laps)
   */
  private processRegularTraining(
    training: Training,
    zonesMap: { [key: number]: number },
    userZones: TrainingZones
  ): void {
    const zone = this.getZoneFromHeartRate(training.averageHeartRate, userZones);
    const totalKm = training.distance?.total || 0;

    if (zone >= 1 && zone <= 5 && zonesMap.hasOwnProperty(zone)) {
      zonesMap[zone] += totalKm;
    }
  }

  /**
   * Determina la zona de entrenamiento basada en la frecuencia cardíaca
   */
  private getZoneFromHeartRate(heartRate: number | undefined, userZones: TrainingZones): number {
    if (!heartRate || !userZones) {
      return 1; // Default zone
    }

    if (heartRate >= userZones.zone1.min && heartRate <= userZones.zone1.max) return 1;
    if (heartRate >= userZones.zone2.min && heartRate <= userZones.zone2.max) return 2;
    if (heartRate >= userZones.zone3.min && heartRate <= userZones.zone3.max) return 3;
    if (heartRate >= userZones.zone4.min && heartRate <= userZones.zone4.max) return 4;
    if (heartRate >= userZones.zone5.min && heartRate <= userZones.zone5.max) return 5;

    return 1; // Default to zone 1 if not in any range
  }

  /**
   * Estima la zona de entrenamiento basada en el nivel de esfuerzo percibido
   */
  private estimateZoneFromEffort(effort: number): number {
    if (effort <= 2) return 1;
    if (effort <= 4) return 2;
    if (effort <= 6) return 3;
    if (effort <= 8) return 4;
    return 5;
  }

  /**
   * Convierte un string de tiempo en formato "HH:MM:SS" o "MM:SS" a minutos
   */
  private timeStringToMinutes(timeString: string): number {
    if (!timeString || typeof timeString !== 'string' || !timeString.includes(':')) {
      return 0;
    }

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
  }
}
