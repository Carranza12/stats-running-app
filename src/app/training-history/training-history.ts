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
  averageHeartRate?: number;
  totalPace?: string;
  warmup?: string;
  warmupDistance?: number;
  warmupTime?: number;
  warmupHeartRate?: number;
  mainWork?: string;
  laps?: TrainingLap[];
  cooldown?: string;
  cooldownDistance?: number;
  cooldownTime?: number;
  cooldownHeartRate?: number;
  notes: string;
  photoUrls: string[];
}

interface TrainingLap {
  id: string;
  type: 'carrera' | 'descanso';
  restType?: 'distancia' | 'tiempo'; // Solo para descansos
  distanceKm?: number;
  distanceMeters?: number;
  time?: string;
  heartRate?: number;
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
  groupedTrainings = signal<Map<string, Training[]>>(new Map());
  isLoading = signal(true);
  isLoadingMore = signal(false);
  hasMore = signal(true);
  selectedTraining = signal<Training | null>(null);
  expandedPhotoUrl = signal<string | null>(null);
  loadingPhotos = signal<Set<string>>(new Set());
  detailsLoading = signal(false);
  showDeleteModal = signal(false);
  trainingToDelete = signal<Training | null>(null);
  selectedTrainingForOptions = signal<Training | null>(null);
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
        orderBy('date', 'desc'),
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
      this.groupTrainings(trainingsData);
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
        orderBy('date', 'desc'),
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
      
      // Reagrupar todos los entrenamientos
      this.groupTrainings(this.trainings());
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

  groupTrainings(trainings: Training[]): void {
    const grouped = new Map<string, Training[]>();
    
    trainings.forEach(training => {
      // Normalizar fecha: asegurar que esté en formato YYYY-MM-DD
      // sin problemas de zona horaria
      const normalizedDate = this.normalizeDateString(training.date);
      
      if (!grouped.has(normalizedDate)) {
        grouped.set(normalizedDate, []);
      }
      grouped.get(normalizedDate)!.push(training);
    });

    // Convertir a Map ordenado por fecha descendente
    const sortedGrouped = new Map(
      [...grouped.entries()].sort((a, b) => {
        const dateA = this.parseDateWithoutTimezone(a[0]);
        const dateB = this.parseDateWithoutTimezone(b[0]);
        return dateB.getTime() - dateA.getTime();
      })
    );

    this.groupedTrainings.set(sortedGrouped);
  }

  private normalizeDateString(dateString: string): string {
    // Si ya está en formato YYYY-MM-DD, devolver como está
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }
    // Si es otra cosa, convertir a formato YYYY-MM-DD
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parseDateWithoutTimezone(dateString: string): Date {
    // Parsear YYYY-MM-DD como fecha local sin considerar zona horaria
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  getGroupedTrainingsArray() {
    return Array.from(this.groupedTrainings().entries());
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  editTraining(training: Training) {
    // Guardar el entrenamiento a editar en localStorage
    localStorage.setItem('editTraining', JSON.stringify(training));
    // Navegar al dashboard donde se abrirá el modal de edición
    this.router.navigate(['/dashboard']);
  }

  goToStats() {
    this.router.navigate(['/my-stats']);
  }

  goToProfile() {
    this.router.navigate(['/mi-perfil']);
  }

  openTrainingDetail(training: Training) {
    this.selectedTraining.set(training);
    // Marcar todas las fotos como cargando y mostrar loading general
    if (training.photoUrls && training.photoUrls.length > 0) {
      const loadingSet = new Set(training.photoUrls);
      this.loadingPhotos.set(loadingSet);
      this.detailsLoading.set(true);
    } else {
      // Si no hay fotos, no mostrar loading
      this.detailsLoading.set(false);
    }
  }

  closeTrainingDetail() {
    this.selectedTraining.set(null);
    this.expandedPhotoUrl.set(null);
  }

  openPhotoFullscreen(photoUrl: string) {
    // Precargar la imagen antes de mostrar el modal
    const img = new Image();
    img.onload = () => {
      this.expandedPhotoUrl.set(photoUrl);
    };
    img.onerror = () => {
      // Si hay error, mostrar igual
      this.expandedPhotoUrl.set(photoUrl);
    };
    img.src = photoUrl;
  }

  closePhotoFullscreen() {
    this.expandedPhotoUrl.set(null);
  }

  openDeleteModal(training: Training) {
    this.trainingToDelete.set(training);
    this.showDeleteModal.set(true);
  }

  closeDeleteModal() {
    this.showDeleteModal.set(false);
    this.trainingToDelete.set(null);
  }

  async deleteTraining() {
    const training = this.trainingToDelete();
    if (!training) return;

    try {
      // Importar deleteDoc y doc
      const { deleteDoc, doc } = await import('@angular/fire/firestore');
      
      const trainingRef = doc(this.firestore, 'trainings', training.id);
      await deleteDoc(trainingRef);

      // Remover el entrenamiento de la lista local
      this.trainings.update(current => current.filter(t => t.id !== training.id));
      
      // Reagrupar los entrenamientos
      this.groupTrainings(this.trainings());

      // Cerrar modales
      this.closeDeleteModal();
      this.closeTrainingDetail();
      this.deselectTraining();

    } catch (error) {
      console.error('Error deleting training:', error);
      // Aquí podrías mostrar un toast de error
    }
  }

  // Selection functionality
  toggleTrainingOptions(training: Training) {
    if (this.isTrainingSelected(training)) {
      this.deselectTraining();
    } else {
      this.selectTrainingForOptions(training);
    }
  }

  selectTrainingForOptions(training: Training) {
    this.selectedTrainingForOptions.set(training);
  }

  deselectTraining() {
    this.selectedTrainingForOptions.set(null);
  }

  isTrainingSelected(training: Training): boolean {
    return this.selectedTrainingForOptions()?.id === training.id;
  }

  onPhotoLoad(photoUrl: string) {
    // Remover foto del set de cargando
    const current = this.loadingPhotos();
    current.delete(photoUrl);
    this.loadingPhotos.set(new Set(current));
    
    // Si no hay más fotos cargando, ocultar el loading general
    if (current.size === 0) {
      this.detailsLoading.set(false);
    }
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

  formatDateWithDay(dateString: string): string {
    // Parsear la fecha sin considerar zona horaria (formato YYYY-MM-DD)
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month es 0-indexed en Date
    return date.toLocaleDateString('es-MX', { 
      weekday: 'long',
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

  formatDistance(distance: { kilometers: number; meters: number }): string {
    // Combinar km y metros en formato decimal con 2 dígitos
    // Ejemplo: 11 km + 110 m = 11.11 km
    const totalKm = distance.kilometers + (distance.meters / 1000);
    return totalKm.toFixed(2);
  }

  calculateWarmupPace(training: Training): string {
    if (!training.warmupDistance || training.warmupDistance <= 0 || !training.warmupTime || training.warmupTime <= 0) {
      return '';
    }
    const paceMinutes = training.warmupTime / training.warmupDistance;
    const minutes = Math.floor(paceMinutes);
    const seconds = Math.round((paceMinutes - minutes) * 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  calculateCooldownPace(training: Training): string {
    if (!training.cooldownDistance || training.cooldownDistance <= 0 || !training.cooldownTime || training.cooldownTime <= 0) {
      return '';
    }
    const paceMinutes = training.cooldownTime / training.cooldownDistance;
    const minutes = Math.floor(paceMinutes);
    const seconds = Math.round((paceMinutes - minutes) * 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Helper function to convert H:MM:SS to total minutes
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

  calculateLapPace(lap: TrainingLap): string {
    // No calcular pace para descansos por tiempo
    if (lap.type === 'descanso' && lap.restType === 'tiempo') {
      return '';
    }

    const totalDistance = (lap.distanceKm || 0) + ((lap.distanceMeters || 0) / 1000);
    if (totalDistance <= 0 || !lap.time || lap.time.trim() === '') {
      return '';
    }
    const timeInMinutes = this.timeStringToMinutes(lap.time);
    if (timeInMinutes <= 0) {
      return '';
    }
    const paceMinutes = timeInMinutes / totalDistance;
    const minutes = Math.floor(paceMinutes);
    const seconds = Math.round((paceMinutes - minutes) * 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
