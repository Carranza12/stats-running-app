import { Component, inject, signal, effect, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { AuthService } from '../core/services/auth.service';
import { PageHeaderService } from '../core/services/page-header.service';

interface RunningGoal {
  id: string;
  label: string;
}

interface ProfileData {
  displayName?: string;
  goals?: string[];
  runnerType?: string;
  photoURL?: string;
  email?: string;
  createdAt?: Date;
  updatedAt?: Date;
  weeklyGoal?: number;
  trainingZonesEnabled?: boolean;
  dateOfBirth?: string; // Fecha de nacimiento en formato YYYY-MM-DD
  maxHeartRate?: number;
  trainingZones?: {
    zone1: { min: number; max: number; name: string; description: string };
    zone2: { min: number; max: number; name: string; description: string };
    zone3: { min: number; max: number; name: string; description: string };
    zone4: { min: number; max: number; name: string; description: string };
    zone5: { min: number; max: number; name: string; description: string };
  };
}

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './profile.css'
})
export class ProfileComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private pageHeaderService = inject(PageHeaderService);

  // Form controls
  displayNameControl = new FormControl('', [Validators.required]);
  weeklyGoalControl = new FormControl(25, [Validators.required, Validators.min(1), Validators.max(200)]);
  dateOfBirthControl = new FormControl<string>('', [Validators.required]);

  // Signals para estado
  profilePhoto = signal<string>('');
  isUploadingPhoto = signal(false);

  // Desktop signals
  userName = signal('Nuevo Usuario');
  runnerTypeDisplay = signal('Principiante');
  windowWidth = signal<number>(0);
  isDesktop = computed(() => this.windowWidth() >= 768);

  // Sidebar signals
  showSidebar = signal(false);
  isMobileView = signal<boolean>(true);

  goalsOptions: RunningGoal[] = [
    { id: 'weekly-5k', label: 'Completar 5km semanales' },
    { id: 'marathon', label: 'Completar un maratón' },
    { id: 'improve-10k', label: 'Mejorar tiempo en 10km' },
    { id: 'daily-run', label: 'Correr diariamente' },
    { id: 'half-marathon', label: 'Completar medio maratón' }
  ];
  selectedGoal = signal<string>(''); // Solo un objetivo seleccionado
  runnerType = signal<'principiante' | 'intermedio' | 'avanzado'>('principiante');
  trainingZonesEnabled = signal<boolean>(false);
  maxHeartRateControl = new FormControl<number | null>(null, [Validators.min(120), Validators.max(220)]);
  trainingZones = signal<{
    zone1: { min: number; max: number; name: string; description: string };
    zone2: { min: number; max: number; name: string; description: string };
    zone3: { min: number; max: number; name: string; description: string };
    zone4: { min: number; max: number; name: string; description: string };
    zone5: { min: number; max: number; name: string; description: string };
  } | null>(null);
  calculatedMaxHR = signal<number | null>(null); // FCM calculada de fecha de nacimiento
  isSaving = signal(false);
  saveError = signal<string>('');

  constructor() {
    // Configurar el header de la página
    this.pageHeaderService.setHeader({
      title: 'Mi Perfil',
      subtitle: 'Configura tu información personal y preferencias de entrenamiento',
      showBackButton: true
    });

    // Effect para manejar window resize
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
  }

  // Effect para inicializar componente
  private initEffect = effect(() => {
    this.loadProfile();
  });

  // Effect para calcular FCM cuando cambia la fecha de nacimiento
  private dateOfBirthEffect = effect(() => {
    const dateOfBirth = this.dateOfBirthControl.value;
    if (dateOfBirth) {
      const maxHR = this.calculateMaxHeartRateFromBirthDate(dateOfBirth);
      this.calculatedMaxHR.set(maxHR);
      this.calculateTrainingZones(maxHR);
    } else {
      this.calculatedMaxHR.set(null);
      this.trainingZones.set(null);
    }
  });

  // Effect para calcular zonas cuando cambia la FCM manual
  private maxHREffect = effect(() => {
    const hr = this.maxHeartRateControl.value;
    if (hr && hr >= 120 && hr <= 220 && !this.calculatedMaxHR()) {
      this.calculateTrainingZones(hr);
    }
  });

  private calculateMaxHeartRateFromBirthDate(dateOfBirth: string): number {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    // Ajustar edad si el cumpleaños no ha pasado este año
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    // Fórmula de frecuencia cardíaca máxima: 220 - edad
    return 220 - age;
  }

  private calculateTrainingZones(maxHR: number) {
    // Zonas basadas en la metodología de Jack Daniels
    const zones = {
      zone1: {
        min: Math.round(maxHR * 0.50),
        max: Math.round(maxHR * 0.60),
        name: 'Zona 1 - Recuperación',
        description: 'Calentamiento, enfriamiento y recuperación activa. Ritmo conversacional.'
      },
      zone2: {
        min: Math.round(maxHR * 0.60) + 1,
        max: Math.round(maxHR * 0.70),
        name: 'Zona 2 - Aeróbica Ligera',
        description: 'Desarrollo aeróbico sostenible. Entrenamientos largos y base aeróbica.'
      },
      zone3: {
        min: Math.round(maxHR * 0.70) + 1,
        max: Math.round(maxHR * 0.80),
        name: 'Zona 3 - Aeróbica Moderada',
        description: 'Mejora eficiencia aeróbica. Ritmo de maratón y entrenamientos tempo.'
      },
      zone4: {
        min: Math.round(maxHR * 0.80) + 1,
        max: Math.round(maxHR * 0.90),
        name: 'Zona 4 - Umbral',
        description: 'Mejora umbral anaeróbico. Entrenamientos intensos y series.'
      },
      zone5: {
        min: Math.round(maxHR * 0.90) + 1,
        max: maxHR,
        name: 'Zona 5 - Máxima',
        description: 'Capacidad anaeróbica máxima. Esfuerzos cortos e intensos.'
      }
    };
    this.trainingZones.set(zones);
  }

  private async loadProfile() {
    try {
      const user = this.authService.currentUser();
      if (user) {
        const profileData = await this.authService.getProfile(user.uid) as ProfileData;
        this.displayNameControl.setValue(profileData.displayName ?? '');
        this.profilePhoto.set(profileData.photoURL ?? '');
        this.runnerType.set((profileData.runnerType as 'principiante' | 'intermedio' | 'avanzado') ?? 'principiante');
        this.weeklyGoalControl.setValue(profileData.weeklyGoal ?? 25);
        this.trainingZonesEnabled.set(profileData.trainingZonesEnabled ?? false);
        this.dateOfBirthControl.setValue(profileData.dateOfBirth ?? '');

        // Update desktop signals
        this.userName.set(profileData.displayName ?? 'Nuevo Usuario');
        this.runnerTypeDisplay.set(this.getRunnerTypeLabel(this.runnerType()));

        // Calcular FCM automáticamente si hay fecha de nacimiento
        if (profileData.dateOfBirth) {
          const maxHR = this.calculateMaxHeartRateFromBirthDate(profileData.dateOfBirth);
          this.calculatedMaxHR.set(maxHR);
          this.calculateTrainingZones(maxHR);
        } else {
          this.maxHeartRateControl.setValue(profileData.maxHeartRate ?? null);
        }

        // Set selected goal
        if (profileData.goals && profileData.goals.length > 0) {
          this.selectedGoal.set(profileData.goals[0]);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  }

  onPhotoSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.uploadPhoto(file);
    }
  }

  private async uploadPhoto(file: File) {
    this.isUploadingPhoto.set(true);
    try {
      const user = this.authService.currentUser();
      if (user) {
        const downloadURL = await this.authService.uploadProfilePhoto(user.uid, file);
        this.profilePhoto.set(downloadURL);
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      this.saveError.set('Error al subir la foto');
    } finally {
      this.isUploadingPhoto.set(false);
    }
  }

  setGoal(goalId: string) {
    this.selectedGoal.set(goalId);
  }

  async saveProfile() {
    if (this.displayNameControl.invalid) {
      this.saveError.set('El nombre es requerido');
      return;
    }

    if (this.weeklyGoalControl.invalid) {
      this.saveError.set('El objetivo semanal debe ser entre 1 y 200 km');
      return;
    }

    if (this.trainingZonesEnabled() && this.dateOfBirthControl.invalid) {
      this.saveError.set('La fecha de nacimiento es requerida para calcular las zonas de entrenamiento');
      return;
    }

    this.isSaving.set(true);
    this.saveError.set('');

    try {
      const user = this.authService.currentUser();
      if (user) {
        const profileData: Partial<ProfileData> = {
          displayName: this.displayNameControl.value ?? undefined,
          goals: this.selectedGoal() ? [this.selectedGoal()] : [],
          runnerType: this.runnerType(),
          photoURL: this.profilePhoto() || undefined,
          weeklyGoal: this.weeklyGoalControl.value ?? 25,
          trainingZonesEnabled: this.trainingZonesEnabled(),
          dateOfBirth: this.dateOfBirthControl.value || undefined,
          maxHeartRate: this.calculatedMaxHR() || this.maxHeartRateControl.value || undefined,
          trainingZones: this.trainingZones() ?? undefined
        };

        // Remove undefined values
        Object.keys(profileData).forEach(key => {
          if (profileData[key as keyof ProfileData] === undefined) {
            delete profileData[key as keyof ProfileData];
          }
        });

        await this.authService.updateProfile(user.uid, profileData as any);
        this.router.navigate(['/dashboard']);
      }
    } catch (error: unknown) {
      this.saveError.set((error as Error).message || 'Error al guardar el perfil');
    } finally {
      this.isSaving.set(false);
    }
  }

  private getRunnerTypeLabel(type: 'principiante' | 'intermedio' | 'avanzado'): string {
    switch (type) {
      case 'principiante': return 'Principiante';
      case 'intermedio': return 'Intermedio';
      case 'avanzado': return 'Avanzado';
      default: return 'Principiante';
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  toggleSidebar() {
    this.showSidebar.update(v => !v);
  }
}