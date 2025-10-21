import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface TrainingStep {
  title: string;
  description: string;
}

interface TrainingData {
  date: string;
  time: string;
  type: string;
  distance: number;
  duration: number;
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

  currentStep = signal(0);
  
  // Training form data
  trainingData = signal<TrainingData>({
    date: new Date().toISOString().split('T')[0],
    time: '',
    type: '',
    distance: 0,
    duration: 0,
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
      title: 'Distancia',
      description: '¿Cuántos kilómetros corriste en total?'
    },
    {
      title: 'Duración',
      description: '¿Cuántos minutos duró tu entrenamiento?'
    },
    {
      title: 'Detalles adicionales',
      description: 'Agrega notas y evidencias de tu entrenamiento'
    }
  ];

  trainingTypes = [
    'Entrenamiento de recuperación',
    'Entrenamiento de pista',
    'Distancia larga',
    'Trote suave',
    'Entrenamiento cruzado'
  ];

  isLastStep = computed(() => this.currentStep() === this.trainingSteps.length - 1);

  closeModal() {
    const modal = document.querySelector('.training-modal');
    if (modal) {
      modal.classList.add('modal-exit');
      setTimeout(() => {
        this.onClose.emit();
        modal.classList.remove('modal-exit');
      }, 300);
    }
  }

  nextStep() {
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

  updateDate(date: string) {
    this.trainingData.update(data => ({ ...data, date }));
  }

  updateTime(time: string) {
    this.trainingData.update(data => ({ ...data, time }));
  }

  updateDistance(distance: number) {
    this.trainingData.update(data => ({ ...data, distance }));
  }

  updateDuration(duration: number) {
    this.trainingData.update(data => ({ ...data, duration }));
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
    this.onSave.emit(this.trainingData());
    this.closeModal();
  }
}
