import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Firestore, collection, addDoc, doc, updateDoc } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { AuthService } from '../../services/auth.service';

interface TrainingStep {
  title: string;
  description: string;
}

interface TrainingData {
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
  warmup?: string;
  mainWork?: string;
  cooldown?: string;
  notes: string;
  photos: File[];
}

@Component({
  selector: 'app-training-modal',
  templateUrl: './training-modal.html',
  styleUrls: ['./training-modal.css'],
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainingModalComponent {
  showModal = input<boolean>(false);
  onClose = output<void>();
  onSave = output<any>();

  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private authService = inject(AuthService);

  constructor() {
    // Efecto para bloquear/desbloquear el scroll del body
    effect(() => {
      if (this.showModal()) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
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
    warmup: '',
    mainWork: '',
    cooldown: '',
    notes: '',
    photos: []
  });

  selectedPhotos = signal<{file: File, preview: string}[]>([]);
  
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

  isLastStep = computed(() => this.currentStep() === 2); // Step 2 is "Detalles", step 3 is success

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
      warmup: '',
      mainWork: '',
      cooldown: '',
      notes: '',
      photos: []
    });
    this.selectedPhotos.set([]);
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

  updateWarmup(warmup: string) {
    this.trainingData.update(data => ({ ...data, warmup }));
  }

  updateMainWork(mainWork: string) {
    this.trainingData.update(data => ({ ...data, mainWork }));
  }

  updateCooldown(cooldown: string) {
    this.trainingData.update(data => ({ ...data, cooldown }));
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

  saveTraining() {
    if (!this.canProceedToNextStep()) {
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
    
    // Primero crear el documento en Firestore (sin las fotos)
    const trainingsCollection = collection(this.firestore, 'trainings');
    const docRef = await addDoc(trainingsCollection, {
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
      warmup: data.warmup || null,
      mainWork: data.mainWork || null,
      cooldown: data.cooldown || null,
      notes: data.notes,
      photoUrls: [],
      createdAt: new Date().toISOString()
    });

    // Ahora subir las fotos usando el ID del documento
    const photoUrls: string[] = [];
    if (data.photos.length > 0) {
      for (const photo of data.photos) {
        // Path: trainings/{training_id}/{filename}
        const storageRef = ref(this.storage, `trainings/${docRef.id}/${photo.name}`);
        await uploadBytes(storageRef, photo);
        const url = await getDownloadURL(storageRef);
        photoUrls.push(url);
      }

      // Actualizar el documento con las URLs de las fotos
      await updateDoc(doc(this.firestore, 'trainings', docRef.id), {
        photoUrls: photoUrls
      });
    }
  }
}
