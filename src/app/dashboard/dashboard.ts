import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { TrainingModalComponent } from '../shared/training-modal/training-modal';

interface TrainingStep {
  title: string;
  description: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NgOptimizedImage, TrainingModalComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  
  showSidebar = signal(false);
  showTrainingModal = signal(false);

  userName = 'Francisco Carranza';
  
  userData = {
    name: 'Francisco Carranza',
    streak: '17 días corriendo seguidos',
    target: {
      current: 14.5,
      goal: 25,
      percentage: 70
    },
    stats: {
      totalDistance: 14.5,
      peakDistance: 24.5,
      calories: 1132,
      avgBPM: 220
    },
    events: [
      {
        title: 'Carrera CDMX',
        description: 'Únete al maratón de 10KM en el centro histórico de la Ciudad de México',
        type: 'success'
      },
      {
        title: 'Ruta del Vino',
        description: 'Carrera de 5KM por los viñedos de Valle de Guadalupe',
        type: 'primary'
      }
    ]
  };

  toggleSidebar() {
    if (this.showSidebar()) {
      const backdrop = document.querySelector('.sidebar-backdrop-enter');
      const sidebar = document.querySelector('.sidebar-enter');
      
      if (backdrop && sidebar) {
        backdrop.classList.add('animate-reverse');
        sidebar.classList.add('animate-reverse');
        
        setTimeout(() => {
          this.showSidebar.set(false);
          backdrop.classList.remove('animate-reverse');
          sidebar.classList.remove('animate-reverse');
        }, 300);
      }
    } else {
      this.showSidebar.set(true);
    }
  }

  toggleTrainingModal() {
    this.showTrainingModal.update(v => !v);
  }

  closeTrainingModal() {
    this.showTrainingModal.set(false);
  }

  handleTrainingSave(trainingData: any) {
    console.log('Nuevo entrenamiento guardado:', trainingData);
    // El modal se cerrará cuando el usuario haga clic en "Volver al inicio"
  }

  goToTrainingHistory() {
    this.router.navigate(['/training-history']);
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
