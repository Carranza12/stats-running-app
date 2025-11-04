import { Component, computed, effect, inject, input, output, signal, Injector, runInInjectionContext, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Firestore, collection, addDoc, doc, updateDoc } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { AuthService } from '../../core/services/auth.service';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { Router } from '@angular/router';

interface TrainingStep {
  title: string;
  description: string;
}

export interface TrainingData {
  date: string;
  time: string;
  type: string;
  title: string;
  kilometers: number;
  meters: number;
  hours: number;
  minutes: number;
  seconds: number;
  effort: number;
  averageHeartRate?: number | null;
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
  photos: File[];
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
  selector: 'app-training-modal',
  templateUrl: './training-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./training-modal.css'],
  imports: [CommonModule, FormsModule],
})
export class TrainingModalComponent {
  showModal = input<boolean>(false);
  onClose = output<void>();
  onSave = output<any>();
  editData = input<any>(null);

  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private authService = inject(AuthService);
  private networkStatus = inject(NetworkStatusService);
  private router = inject(Router);
  private injector = inject(Injector);

  constructor() {
    // Efecto para bloquear/desbloquear el scroll del body
    effect(() => {
      if (this.showModal()) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    });

    // Efecto para cargar datos de edición
    effect(() => {
      const data = this.editData();
      if (data) {
        this.loadEditData(data);
      }
    });
  }

  currentStep = signal(0);
  isSaving = signal(false);
  saveSuccess = signal(false);
  
  // Training form data
  trainingData = signal<TrainingData>({
    date: '',
    time: '',
    type: '',
    title: '',
    kilometers: 0,
    meters: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    effort: 0,
    averageHeartRate: null,
    warmup: '',
    warmupDistance: undefined,
    warmupTime: undefined,
    warmupHeartRate: undefined,
    mainWork: '',
    laps: [],
    cooldown: '',
    cooldownDistance: undefined,
    cooldownTime: undefined,
    cooldownHeartRate: undefined,
    notes: '',
    photos: []
  });

  selectedPhotos = signal<{file: File, preview: string}[]>([]);
  existingPhotos = signal<string[]>([]);
  expandedPhoto = signal<string | null>(null);
  showDeletePhotoConfirm = signal<{show: boolean, photoUrl: string, index: number}>({show: false, photoUrl: '', index: -1});
  
  trainingSteps: TrainingStep[] = [
    {
      title: 'Fecha y Hora',
      description: '¿Cuándo realizaste el entrenamiento?'
    },
    {
      title: 'Tipo de entrenamiento',
      description: '¿Qué tipo de entrenamiento realizaste?'
    },
    {
      title: 'Detalles del entrenamiento',
      description: 'Completa la información de tu sesión'
    },
    {
      title: 'Entrenamiento guardado',
      description: '¡Tu entrenamiento se ha guardado exitosamente!'
    }
  ];

  trainingTypes = [
    'Entrenamiento de recuperación',
    'Entrenamiento de pista o de intensidad',
    'Distancia larga',
    'Trote suave',
    'Entrenamiento cruzado',
    'Ejercicios de fuerza'
  ];

  isEditing = computed(() => this.editData() !== null);

  isLastStep = computed(() => this.currentStep() === 2); // Step 2 is "Detalles", step 3 is success

    // Computed paces
  warmupPace = computed(() => {
    const data = this.trainingData();
    if (data.warmupDistance && data.warmupDistance > 0 && data.warmupTime && data.warmupTime > 0) {
      const paceMinutes = data.warmupTime / data.warmupDistance;
      const minutes = Math.floor(paceMinutes);
      const seconds = Math.round((paceMinutes - minutes) * 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    return '';
  });

  cooldownPace = computed(() => {
    const data = this.trainingData();
    if (data.cooldownDistance && data.cooldownDistance > 0 && data.cooldownTime && data.cooldownTime > 0) {
      const paceMinutes = data.cooldownTime / data.cooldownDistance;
      const minutes = Math.floor(paceMinutes);
      const seconds = Math.round((paceMinutes - minutes) * 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    return '';
  });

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

  // Computed lap paces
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

  // Lap management methods
  addLap() {
    const newLap: TrainingLap = {
      id: Date.now().toString(),
      type: 'carrera',
      distanceKm: undefined,
      distanceMeters: undefined,
      time: undefined,
      heartRate: undefined
    };
    this.trainingData.update(data => ({
      ...data,
      laps: [...(data.laps || []), newLap]
    }));
  }

  removeLap(lapId: string) {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).filter(lap => lap.id !== lapId)
    }));
  }

  updateLapType(lapId: string, type: 'carrera' | 'descanso') {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).map(lap =>
        lap.id === lapId ? { ...lap, type } : lap
      )
    }));
  }

  updateLapDistanceKm(lapId: string, distanceKm: number) {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).map(lap =>
        lap.id === lapId ? { ...lap, distanceKm } : lap
      )
    }));
  }

  updateLapDistanceMeters(lapId: string, distanceMeters: number) {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).map(lap =>
        lap.id === lapId ? { ...lap, distanceMeters } : lap
      )
    }));
  }

  updateLapTime(lapId: string, time: string) {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).map(lap =>
        lap.id === lapId ? { ...lap, time } : lap
      )
    }));
  }

  updateLapRestType(lapId: string, restType: 'distancia' | 'tiempo') {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).map(lap =>
        lap.id === lapId ? { ...lap, restType } : lap
      )
    }));
  }

  updateLapHeartRate(lapId: string, heartRate: number) {
    this.trainingData.update(data => ({
      ...data,
      laps: (data.laps || []).map(lap =>
        lap.id === lapId ? { ...lap, heartRate } : lap
      )
    }));
  }

  // TrackBy function for laps
  trackByLapId(index: number, lap: TrainingLap): string {
    return lap.id;
  }

  // Validación de campos obligatorios por paso
  canProceedToNextStep = computed(() => {
    const data = this.trainingData();
    
    switch (this.currentStep()) {
      case 0: // Paso 1: Fecha y Hora
        return data.date !== '' && data.time !== '';
      
      case 1: // Paso 2: Tipo de entrenamiento
        return data.type !== '';
      
      case 2: // Paso 3: Detalles
        // Título es obligatorio
        if (!data.title) return false;
        
        // Distancia es obligatoria si NO es Entrenamiento cruzado
        if (data.type !== 'Entrenamiento cruzado') {
          if (data.kilometers === 0 && data.meters === 0) return false;
        }
        
        // Duración es obligatoria
        if (data.hours === 0 && data.minutes === 0 && data.seconds === 0) return false;
        
        // Campos específicos de pista/intensidad son obligatorios si están visibles
        if (data.type === 'Entrenamiento de pista o de intensidad') {
          if (!data.warmup || !data.mainWork || !data.cooldown) return false;
        }
        
        // Esfuerzo es obligatorio
        if (data.effort === 0) return false;
        
        // Notas son obligatorias
        if (!data.notes) return false;
        
        return true;
      
      default:
        return true;
    }
  });

  getStepClasses(stepIndex: number): string {
    if (stepIndex < this.currentStep()) {
      // Completed step
      return 'bg-green-500 border-green-500 text-white';
    } else if (stepIndex === this.currentStep()) {
      // Current step
      return 'bg-blue-500 border-blue-500 text-white';
    } else {
      // Future step
      return 'bg-gray-800 border-gray-600 text-gray-400';
    }
  }

  getEffortClasses(level: number): string {
    const isSelected = this.trainingData().effort === level;
    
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

  closeModal() {
    const modal = document.querySelector('.training-modal');
    if (modal) {
      modal.classList.add('modal-exit');
      setTimeout(() => {
        this.resetForm();
        this.onClose.emit();
        modal.classList.remove('modal-exit');
      }, 300);
    }
  }

  resetForm() {
    this.currentStep.set(0);
    this.isSaving.set(false);
    this.saveSuccess.set(false);
    this.trainingData.set({
      date: '',
      time: '',
      type: '',
      title: '',
      kilometers: 0,
      meters: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      effort: 0,
      averageHeartRate: undefined,
      warmup: '',
      warmupDistance: undefined,
      warmupTime: undefined,
      warmupHeartRate: undefined,
      mainWork: '',
      laps: [],
      cooldown: '',
      cooldownDistance: undefined,
      cooldownTime: undefined,
      cooldownHeartRate: undefined,
      notes: '',
      photos: []
    });
    this.selectedPhotos.set([]);
    this.existingPhotos.set([]);
    this.expandedPhoto.set(null);
    this.showDeletePhotoConfirm.set({show: false, photoUrl: '', index: -1});
  }

  nextStep() {
    if (!this.canProceedToNextStep()) {
      return; // No permitir avanzar si no se cumplen las validaciones
    }
    
    if (this.currentStep() < this.trainingSteps.length - 1) {
      this.currentStep.update(step => step + 1);
    } else {
      this.saveTraining();
    }
  }

  previousStep() {
    if (this.currentStep() > 0) {
      this.currentStep.update(step => step - 1);
    }
  }

  selectTrainingType(type: string) {
    this.trainingData.update(data => ({ ...data, type }));
  }

  updateTitle(title: string) {
    this.trainingData.update(data => ({ ...data, title }));
  }

  updateDate(date: string) {
    this.trainingData.update(data => ({ ...data, date }));
  }

  updateTime(time: string) {
    this.trainingData.update(data => ({ ...data, time }));
  }

  updateKilometers(kilometers: number) {
    this.trainingData.update(data => ({ ...data, kilometers }));
  }

  updateMeters(meters: number) {
    this.trainingData.update(data => ({ ...data, meters }));
  }

  updateHours(hours: number) {
    this.trainingData.update(data => ({ ...data, hours }));
  }

  updateMinutes(minutes: number) {
    this.trainingData.update(data => ({ ...data, minutes }));
  }

  updateSeconds(seconds: number) {
    this.trainingData.update(data => ({ ...data, seconds }));
  }

  updateEffort(effort: number) {
    this.trainingData.update(data => ({ ...data, effort }));
  }

  updateAverageHeartRate(heartRate: number) {
    this.trainingData.update(data => ({ ...data, averageHeartRate: heartRate }));
  }

  updateWarmup(warmup: string) {
    this.trainingData.update(data => ({ ...data, warmup }));
  }

  updateMainWork(mainWork: string) {
    this.trainingData.update(data => ({ ...data, mainWork }));
  }

  updateCooldown(cooldown: string) {
    this.trainingData.update(data => ({ ...data, cooldown }));
  }

  updateWarmupDistance(distance: number) {
    this.trainingData.update(data => ({ ...data, warmupDistance: distance }));
  }

  updateWarmupTime(time: number) {
    this.trainingData.update(data => ({ ...data, warmupTime: time }));
  }

  updateWarmupHeartRate(heartRate: number) {
    this.trainingData.update(data => ({ ...data, warmupHeartRate: heartRate }));
  }

  updateCooldownDistance(distance: number) {
    this.trainingData.update(data => ({ ...data, cooldownDistance: distance }));
  }

  updateCooldownTime(time: number) {
    this.trainingData.update(data => ({ ...data, cooldownTime: time }));
  }

  updateCooldownHeartRate(heartRate: number) {
    this.trainingData.update(data => ({ ...data, cooldownHeartRate: heartRate }));
  }

  updateNotes(notes: string) {
    this.trainingData.update(data => ({ ...data, notes }));
  }

  onFileSelect(event: any) {
    const files = Array.from(event.target.files) as File[];
    const newPhotos: {file: File, preview: string}[] = [];

    files.forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          newPhotos.push({
            file: file,
            preview: e.target?.result as string
          });
          
          if (newPhotos.length === files.length) {
            this.selectedPhotos.update(current => [...current, ...newPhotos]);
            this.trainingData.update(data => ({ 
              ...data, 
              photos: [...data.photos, ...files] 
            }));
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  removePhoto(index: number) {
    this.selectedPhotos.update(photos => photos.filter((_, i) => i !== index));
    this.trainingData.update(data => ({
      ...data,
      photos: data.photos.filter((_, i) => i !== index)
    }));
  }

  removeExistingPhoto(index: number) {
    const photoUrl = this.existingPhotos()[index];
    this.showDeletePhotoConfirm.set({show: true, photoUrl, index});
  }

  confirmRemoveExistingPhoto() {
    const { index } = this.showDeletePhotoConfirm();
    this.existingPhotos.update(photos => photos.filter((_, i) => i !== index));
    this.closeDeletePhotoConfirm();
  }

  closeDeletePhotoConfirm() {
    this.showDeletePhotoConfirm.set({show: false, photoUrl: '', index: -1});
  }

  expandPhoto(photoUrl: string) {
    this.expandedPhoto.set(photoUrl);
  }

  closeExpandedPhoto() {
    this.expandedPhoto.set(null);
  }

  saveTraining() {
    if (!this.canProceedToNextStep()) {
      return;
    }

    // Verificar conexión antes de intentar guardar
    if (!this.networkStatus.isOnline) {
      this.isSaving.set(false);
      this.router.navigate(['/offline']);
      return;
    }

    this.isSaving.set(true);

    this.saveToFirebase().then(() => {
      this.isSaving.set(false);
      this.saveSuccess.set(true);
      this.currentStep.set(3); // Move to success step
      this.onSave.emit(this.trainingData());
    }).catch((error) => {
      console.error('Error saving training:', error);
      this.isSaving.set(false);
      alert('Error al guardar el entrenamiento. Por favor, intenta de nuevo.');
    });
  }

  async saveToFirebase() {
    const data = this.trainingData();
    const currentUser = this.authService.currentUser();
    
    if (!currentUser) {
      throw new Error('Usuario no autenticado');
    }

    // Calcular el ritmo total de la sesión
    const totalDistance = data.kilometers + (data.meters / 1000);
    const totalMinutes = (data.hours * 60) + data.minutes + (data.seconds / 60);
    const totalPace = totalDistance > 0 && totalMinutes > 0 ? totalMinutes / totalDistance : 0;
    const paceMinutes = Math.floor(totalPace);
    const paceSeconds = Math.round((totalPace - paceMinutes) * 60);
    const totalPaceFormatted = totalPace > 0 ? `${paceMinutes}:${paceSeconds.toString().padStart(2, '0')}` : null;

    // Calcular pulso promedio general
    let averageHeartRate = null;
    
    // Solo calcular automáticamente para entrenamientos de pista
    if (data.type === 'Entrenamiento de pista o de intensidad') {
      const heartRates: number[] = [];
      
      if (data.warmupHeartRate) heartRates.push(data.warmupHeartRate);
      if (data.cooldownHeartRate) heartRates.push(data.cooldownHeartRate);
      
      if (data.laps) {
        data.laps.forEach(lap => {
          if (lap.heartRate && lap.heartRate > 0) heartRates.push(lap.heartRate);
        });
      }
      
      if (heartRates.length > 0) {
        averageHeartRate = Math.round(heartRates.reduce((sum, hr) => sum + hr, 0) / heartRates.length);
      }
    }
    // Para otros tipos de entrenamiento, usar el valor manual del usuario
    
    // Crear o actualizar el documento en Firestore (sin las fotos)
    const trainingsCollection = runInInjectionContext(this.injector, () => collection(this.firestore, 'trainings'));
    let docRef: any;
    
    if (this.isEditing()) {
      // Edición: actualizar documento existente
      const editData = this.editData();
      docRef = doc(this.firestore, 'trainings', editData.id);
      await runInInjectionContext(this.injector, () => updateDoc(docRef, {
        user_id: currentUser.uid,
        date: data.date,
        time: data.time,
        type: data.type,
        title: data.title,
        distance: {
          kilometers: data.kilometers,
          meters: data.meters,
          total: data.kilometers + (data.meters / 1000)
        },
        duration: {
          hours: data.hours,
          minutes: data.minutes,
          seconds: data.seconds,
          totalMinutes: (data.hours * 60) + data.minutes + (data.seconds / 60)
        },
        effort: data.effort,
        averageHeartRate: data.type === 'Entrenamiento de pista o de intensidad' 
          ? averageHeartRate 
          : (data.averageHeartRate === null ? null : data.averageHeartRate),
        totalPace: totalPaceFormatted,
        warmup: data.warmup || null,
        warmupDistance: data.warmupDistance || 0,
        warmupTime: data.warmupTime || 0,
        warmupHeartRate: data.warmupHeartRate || 0,
        mainWork: data.mainWork || null,
        laps: data.laps ? data.laps.map(lap => ({
          id: lap.id,
          type: lap.type,
          ...(lap.type === 'descanso' && lap.restType && { restType: lap.restType }),
          distanceKm: lap.distanceKm || 0,
          distanceMeters: lap.distanceMeters || 0,
          time: lap.time || '',
          heartRate: lap.heartRate || 0
        })) : null,
        cooldown: data.cooldown || null,
        cooldownDistance: data.cooldownDistance || 0,
        cooldownTime: data.cooldownTime || 0,
        cooldownHeartRate: data.cooldownHeartRate || 0,
        notes: data.notes,
        photoUrls: editData.photoUrls || [], // Mantener fotos existentes
        updatedAt: new Date().toISOString()
      }));
    } else {
      // Creación: crear nuevo documento
      docRef = await runInInjectionContext(this.injector, () => addDoc(trainingsCollection, {
        user_id: currentUser.uid,
        date: data.date,
        time: data.time,
        type: data.type,
        title: data.title,
        distance: {
          kilometers: data.kilometers,
          meters: data.meters,
          total: data.kilometers + (data.meters / 1000)
        },
        duration: {
          hours: data.hours,
          minutes: data.minutes,
          seconds: data.seconds,
          totalMinutes: (data.hours * 60) + data.minutes + (data.seconds / 60)
        },
        effort: data.effort,
        averageHeartRate: data.type === 'Entrenamiento de pista o de intensidad' 
          ? averageHeartRate 
          : (data.averageHeartRate === null ? null : data.averageHeartRate),
        totalPace: totalPaceFormatted,
        warmup: data.warmup || null,
        warmupDistance: data.warmupDistance || 0,
        warmupTime: data.warmupTime || 0,
        warmupHeartRate: data.warmupHeartRate || 0,
        mainWork: data.mainWork || null,
        laps: data.laps ? data.laps.map(lap => ({
          id: lap.id,
          type: lap.type,
          ...(lap.type === 'descanso' && lap.restType && { restType: lap.restType }),
          distanceKm: lap.distanceKm || 0,
          distanceMeters: lap.distanceMeters || 0,
          time: lap.time || '',
          heartRate: lap.heartRate || 0
        })) : null,
        cooldown: data.cooldown || null,
        cooldownDistance: data.cooldownDistance || 0,
        cooldownTime: data.cooldownTime || 0,
        cooldownHeartRate: data.cooldownHeartRate || 0,
        notes: data.notes,
        photoUrls: [],
        createdAt: new Date().toISOString()
      }));
    }

    // Ahora subir las fotos usando el ID del documento
    let finalPhotoUrls: string[] = [];
    
    if (this.isEditing()) {
      // Para edición: mantener fotos existentes y agregar nuevas
      finalPhotoUrls = [...this.existingPhotos()];
    }
    
    if (data.photos.length > 0) {
      for (const photo of data.photos) {
        // Path: trainings/{training_id}/{filename}
        const storageRef = ref(this.storage, `trainings/${docRef.id}/${photo.name}`);
        await runInInjectionContext(this.injector, () => uploadBytes(storageRef, photo));
        const url = await runInInjectionContext(this.injector, () => getDownloadURL(storageRef));
        finalPhotoUrls.push(url);
      }
    }

    // Actualizar el documento con las URLs de las fotos
    await runInInjectionContext(this.injector, () => updateDoc(doc(this.firestore, 'trainings', docRef.id), {
      photoUrls: finalPhotoUrls
    }));
  }

  private loadEditData(data: any) {
    // Cargar datos del entrenamiento a editar
    this.trainingData.set({
      date: data.date || '',
      time: data.time || '',
      type: data.type || '',
      title: data.title || '',
      kilometers: data.distance?.kilometers || 0,
      meters: data.distance?.meters || 0,
      hours: data.duration?.hours || 0,
      minutes: data.duration?.minutes || 0,
      seconds: data.duration?.seconds || 0,
      effort: data.effort || 0,
      averageHeartRate: data.averageHeartRate ?? null,
      warmup: data.warmup || '',
      warmupDistance: data.warmupDistance,
      warmupTime: data.warmupTime,
      warmupHeartRate: data.warmupHeartRate,
      mainWork: data.mainWork || '',
      laps: data.laps || [],
      cooldown: data.cooldown || '',
      cooldownDistance: data.cooldownDistance,
      cooldownTime: data.cooldownTime,
      cooldownHeartRate: data.cooldownHeartRate,
      notes: data.notes || '',
      photos: [] // Las fotos existentes se manejan por separado
    });

    // Cargar fotos existentes
    this.existingPhotos.set(data.photoUrls || []);

    // Resetear el paso actual para que empiece desde el principio
    this.currentStep.set(0);
  }
}
