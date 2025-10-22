import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Firestore, collection, query, orderBy, limit, getDocs, startAfter, QueryDocumentSnapshot, where } from '@angular/fire/firestore';
import { AuthService } from '../services/auth.service';

interface Training {
  id: string;
  user_id: string;
  date: string;
  time: string;
  type: string;
  title: string;
  distance: {
    kilometers: number;
    meters: number;
    total: number;
  };
  duration: {
    hours: number;
    minutes: number;
    seconds: number;
    totalMinutes: number;
  };
  effort: number;
  warmup?: string;
  mainWork?: string;
  cooldown?: string;
  notes: string;
  photoUrls: string[];
  createdAt: string;
}

@Component({
  selector: 'app-training-history',
  imports: [CommonModule],
  templateUrl: './training-history.html',
  styleUrl: './training-history.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainingHistoryComponent {
  private firestore = inject(Firestore);
  private router = inject(Router);
  private authService = inject(AuthService);

  trainings = signal<Training[]>([]);
  isLoading = signal(true);
  isLoadingMore = signal(false);
  hasMore = signal(true);
  selectedTraining = signal<Training | null>(null);
  lastVisible: QueryDocumentSnapshot | null = null;
  readonly ITEMS_PER_PAGE = 3;

  ngOnInit() {
    this.loadTrainings();
  }

  async loadTrainings() {
    try {
      this.isLoading.set(true);
      const currentUser = this.authService.currentUser();
      
      if (!currentUser) {
        console.error('Usuario no autenticado');
        this.trainings.set([]);
        this.hasMore.set(false);
        return;
      }

      const trainingsCollection = collection(this.firestore, 'trainings');
      const q = query(
        trainingsCollection,
        where('user_id', '==', currentUser.uid),
        orderBy('createdAt', 'desc'),
        limit(this.ITEMS_PER_PAGE)
      );
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        this.hasMore.set(false);
        this.trainings.set([]);
        return;
      }

      const trainingsData: Training[] = [];
      querySnapshot.forEach((doc) => {
        trainingsData.push({
          id: doc.id,
          ...doc.data()
        } as Training);
      });
      
      // Guardar el último documento para paginación
      this.lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
      this.hasMore.set(querySnapshot.docs.length === this.ITEMS_PER_PAGE);
      
      this.trainings.set(trainingsData);
    } catch (error) {
      console.error('Error loading trainings:', error);
      this.hasMore.set(false);
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadMoreTrainings() {
    if (!this.hasMore() || this.isLoadingMore() || !this.lastVisible) {
      return;
    }

    try {
      this.isLoadingMore.set(true);
      const currentUser = this.authService.currentUser();
      
      if (!currentUser) {
        console.error('Usuario no autenticado');
        this.hasMore.set(false);
        return;
      }

      const trainingsCollection = collection(this.firestore, 'trainings');
      const q = query(
        trainingsCollection,
        where('user_id', '==', currentUser.uid),
        orderBy('createdAt', 'desc'),
        startAfter(this.lastVisible),
        limit(this.ITEMS_PER_PAGE)
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        this.hasMore.set(false);
        return;
      }

      const trainingsData: Training[] = [];
      querySnapshot.forEach((doc) => {
        trainingsData.push({
          id: doc.id,
          ...doc.data()
        } as Training);
      });

      // Actualizar el último documento visible
      this.lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
      this.hasMore.set(querySnapshot.docs.length === this.ITEMS_PER_PAGE);

      // Agregar los nuevos entrenamientos a la lista existente
      this.trainings.update(current => [...current, ...trainingsData]);
    } catch (error) {
      console.error('Error loading more trainings:', error);
      this.hasMore.set(false);
    } finally {
      this.isLoadingMore.set(false);
    }
  }

  onScroll(event: Event) {
    const element = event.target as HTMLElement;
    const threshold = 100; // Cargar más cuando esté a 100px del final
    const position = element.scrollTop + element.clientHeight;
    const height = element.scrollHeight;

    if (position >= height - threshold && this.hasMore() && !this.isLoadingMore()) {
      this.loadMoreTrainings();
    }
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  openTrainingDetail(training: Training) {
    this.selectedTraining.set(training);
  }

  closeTrainingDetail() {
    this.selectedTraining.set(null);
  }

  getEffortColor(effort: number): string {
    if (effort <= 3) return 'text-green-400';
    if (effort <= 5) return 'text-yellow-400';
    if (effort <= 7) return 'text-orange-400';
    return 'text-red-400';
  }

  getEffortBgColor(effort: number): string {
    if (effort <= 3) return 'bg-green-500/20';
    if (effort <= 5) return 'bg-yellow-500/20';
    if (effort <= 7) return 'bg-orange-500/20';
    return 'bg-red-500/20';
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  formatDuration(duration: { hours: number; minutes: number; seconds: number }): string {
    const parts = [];
    if (duration.hours > 0) parts.push(`${duration.hours}h`);
    if (duration.minutes > 0) parts.push(`${duration.minutes}m`);
    if (duration.seconds > 0) parts.push(`${duration.seconds}s`);
    return parts.join(' ') || '0s';
  }

  calculatePace(training: Training): string {
    // Solo calcular pace si hay distancia
    if (!training.distance || training.distance.total === 0) {
      return 'N/A';
    }

    // Convertir duración total a segundos
    const totalSeconds = 
      (training.duration.hours * 3600) + 
      (training.duration.minutes * 60) + 
      training.duration.seconds;

    // Calcular segundos por kilómetro
    const secondsPerKm = totalSeconds / training.distance.total;

    // Convertir a minutos y segundos
    const paceMinutes = Math.floor(secondsPerKm / 60);
    const paceSeconds = Math.round(secondsPerKm % 60);

    return `${paceMinutes}:${paceSeconds.toString().padStart(2, '0')} /km`;
  }
}
