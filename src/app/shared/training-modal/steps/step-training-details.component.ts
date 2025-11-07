import { Component, input, output, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface TrainingLap {
  id: string;
  type: 'carrera' | 'descanso';
  restType?: 'distancia' | 'tiempo';
  distanceKm?: number;
  distanceMeters?: number;
  time?: string;
  heartRate?: number;
}

@Component({
  selector: 'app-step-training-details',
  templateUrl: './step-training-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./step-training-details.component.css'],
  imports: [CommonModule, FormsModule],
})
export class StepTrainingDetailsComponent {
  // Inputs
  trainingType = input<string>('');
  title = input<string>('');
  kilometers = input<number>(0);
  meters = input<number>(0);
  hours = input<number>(0);
  minutes = input<number>(0);
  seconds = input<number>(0);
  effort = input<number>(0);
  averageHeartRate = input<number | null>(null);
  warmup = input<string>('');
  warmupDistance = input<number | undefined>(undefined);
  warmupTime = input<number | undefined>(undefined);
  warmupHeartRate = input<number | undefined>(undefined);
  mainWork = input<string>('');
  laps = input<TrainingLap[]>([]);
  cooldown = input<string>('');
  cooldownDistance = input<number | undefined>(undefined);
  cooldownTime = input<number | undefined>(undefined);
  cooldownHeartRate = input<number | undefined>(undefined);
  notes = input<string>('');

  // Photo related inputs
  selectedPhotos = input<{ file: File, preview: string }[]>([]);
  existingPhotos = input<string[]>([]);

  // Outputs
  titleChange = output<string>();
  kilometersChange = output<number>();
  metersChange = output<number>();
  hoursChange = output<number>();
  minutesChange = output<number>();
  secondsChange = output<number>();
  effortChange = output<number>();
  averageHeartRateChange = output<number>();
  warmupChange = output<string>();
  warmupDistanceChange = output<number>();
  warmupTimeChange = output<number>();
  warmupHeartRateChange = output<number>();
  mainWorkChange = output<string>();
  lapsChange = output<TrainingLap[]>();
  cooldownChange = output<string>();
  cooldownDistanceChange = output<number>();
  cooldownTimeChange = output<number>();
  cooldownHeartRateChange = output<number>();
  notesChange = output<string>();

  // Photo related outputs
  fileSelect = output<any>();
  removePhoto = output<number>();
  removeExistingPhoto = output<number>();
  expandPhoto = output<string>();

  // Computed properties
  warmupPace = computed(() => {
    const distance = this.warmupDistance();
    const time = this.warmupTime();
    if (distance && distance > 0 && time && time > 0) {
      const paceMinutes = time / distance;
      const minutes = Math.floor(paceMinutes);
      const seconds = Math.round((paceMinutes - minutes) * 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    return '';
  });

  cooldownPace = computed(() => {
    const distance = this.cooldownDistance();
    const time = this.cooldownTime();
    if (distance && distance > 0 && time && time > 0) {
      const paceMinutes = time / distance;
      const minutes = Math.floor(paceMinutes);
      const seconds = Math.round((paceMinutes - minutes) * 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    return '';
  });

  // Methods
  addLap() {
    const newLap: TrainingLap = {
      id: Date.now().toString(),
      type: 'carrera',
      distanceKm: undefined,
      distanceMeters: undefined,
      time: undefined,
      heartRate: undefined
    };
    this.lapsChange.emit([...this.laps(), newLap]);
  }

  removeLap(lapId: string) {
    this.lapsChange.emit(this.laps().filter(lap => lap.id !== lapId));
  }

  updateLapType(lapId: string, type: 'carrera' | 'descanso') {
    this.lapsChange.emit(this.laps().map(lap =>
      lap.id === lapId ? { ...lap, type } : lap
    ));
  }

  updateLapDistanceKm(lapId: string, distanceKm: number) {
    this.lapsChange.emit(this.laps().map(lap =>
      lap.id === lapId ? { ...lap, distanceKm } : lap
    ));
  }

  updateLapDistanceMeters(lapId: string, distanceMeters: number) {
    this.lapsChange.emit(this.laps().map(lap =>
      lap.id === lapId ? { ...lap, distanceMeters } : lap
    ));
  }

  updateLapTime(lapId: string, time: string) {
    this.lapsChange.emit(this.laps().map(lap =>
      lap.id === lapId ? { ...lap, time } : lap
    ));
  }

  updateLapRestType(lapId: string, restType: 'distancia' | 'tiempo') {
    this.lapsChange.emit(this.laps().map(lap =>
      lap.id === lapId ? { ...lap, restType } : lap
    ));
  }

  updateLapHeartRate(lapId: string, heartRate: number) {
    this.lapsChange.emit(this.laps().map(lap =>
      lap.id === lapId ? { ...lap, heartRate } : lap
    ));
  }

  getLapPace = (lap: TrainingLap) => {
    // No calcular pace para descansos por tiempo
    if (lap.type === 'descanso' && lap.restType === 'tiempo') {
      return '';
    }

    const totalDistance = (lap.distanceKm || 0) + ((lap.distanceMeters || 0) / 1000);
    if (totalDistance > 0 && lap.time && lap.time.trim() !== '') {
      const timeInMinutes = this.timeStringToMinutes(lap.time);
      if (timeInMinutes > 0) {
        const paceMinutes = timeInMinutes / totalDistance;
        const minutes = Math.floor(paceMinutes);
        const seconds = Math.round((paceMinutes - minutes) * 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
    }
    return '';
  };

  getEffortClasses(level: number): string {
    const isSelected = this.effort() === level;

    if (isSelected) {
      // Colores según el nivel de esfuerzo
      if (level <= 3) {
        return 'bg-green-500 text-white scale-110';
      } else if (level <= 5) {
        return 'bg-yellow-500 text-white scale-110';
      } else if (level <= 7) {
        return 'bg-orange-500 text-white scale-110';
      } else {
        return 'bg-red-500 text-white scale-110';
      }
    } else {
      // No seleccionado
      if (level <= 3) {
        return 'bg-gray-800 text-green-400 hover:bg-gray-700';
      } else if (level <= 5) {
        return 'bg-gray-800 text-yellow-400 hover:bg-gray-700';
      } else if (level <= 7) {
        return 'bg-gray-800 text-orange-400 hover:bg-gray-700';
      } else {
        return 'bg-gray-800 text-red-400 hover:bg-gray-700';
      }
    }
  }

  private timeStringToMinutes(timeString: string): number {
    if (!timeString || !timeString.includes(':')) return 0;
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