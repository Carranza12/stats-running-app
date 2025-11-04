import { Injectable, inject, signal, computed, Injector, runInInjectionContext } from '@angular/core';
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User, authState, updateProfile as updateFirebaseProfile } from '@angular/fire/auth';
import { Firestore, doc, setDoc, updateDoc, getDoc } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { Observable, map } from 'rxjs';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { NetworkStatusService } from './network-status.service';

interface TrainingZones {
  zone1: { min: number; max: number; name: string; description: string };
  zone2: { min: number; max: number; name: string; description: string };
  zone3: { min: number; max: number; name: string; description: string };
  zone4: { min: number; max: number; name: string; description: string };
  zone5: { min: number; max: number; name: string; description: string };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private networkStatus = inject(NetworkStatusService);
  private injector = inject(Injector);

  // Cache para perfil de usuario
  private profileCache = new Map<string, { data: unknown, timestamp: number }>();
  private readonly PROFILE_CACHE_DURATION = 10 * 60 * 1000; // 10 minutos

  currentUser = toSignal(
    runInInjectionContext(this.injector, () => authState(this.auth)),
    { initialValue: null }
  );
  isAuthenticated = computed(() => !!this.currentUser());
  readonly isAuthenticated$ = toObservable(this.isAuthenticated);

  async login(email: string, password: string) {
    try {
      const userCredential = await runInInjectionContext(this.injector, () => 
        signInWithEmailAndPassword(this.auth, email, password)
      );
      return userCredential.user;
    } catch (error: unknown) {
      throw this.handleAuthError(error);
    }
  }

  async register(email: string, password: string, displayName: string) {
    try {
      const userCredential = await runInInjectionContext(this.injector, () => 
        createUserWithEmailAndPassword(this.auth, email, password)
      );
      const user = userCredential.user;

      // Create user document in Firestore
      await runInInjectionContext(this.injector, () => 
        setDoc(doc(this.firestore, 'users', user.uid), {
          email,
          displayName,
          createdAt: new Date()
        })
      );

      return user;
    } catch (error: unknown) {
      throw this.handleAuthError(error);
    }
  }

  async logout() {
    try {
      await runInInjectionContext(this.injector, () => signOut(this.auth));
    } catch (error: unknown) {
      throw this.handleAuthError(error);
    }
  }

  async updateProfile(userId: string, data: { 
    displayName?: string; 
    goals?: string[]; 
    runnerType?: string; 
    photoURL?: string; 
    weeklyGoal?: number;
    trainingZonesEnabled?: boolean;
    dateOfBirth?: string;
    maxHeartRate?: number;
    trainingZones?: TrainingZones;
  }) {
    try {
      await runInInjectionContext(this.injector, async () => {
        const userRef = doc(this.firestore, 'users', userId);
        await updateDoc(userRef, {
          ...data,
          updatedAt: new Date()
        });
      });

      // Update Firebase Auth profile if displayName changed
      if (data.displayName && this.currentUser()) {
        await runInInjectionContext(this.injector, () => 
          updateFirebaseProfile(this.currentUser()!, { displayName: data.displayName })
        );
      }
    } catch (error: unknown) {
      throw new Error('Error al actualizar el perfil');
    }
  }

  async getProfile(userId: string) {
    // Verificar cache primero
    const cached = this.profileCache.get(userId);
    if (cached && (Date.now() - cached.timestamp) < this.PROFILE_CACHE_DURATION) {
      return cached.data;
    }

    // Si está offline, retornar datos cacheados si existen
    if (!this.networkStatus.isOnline) {
      if (cached) {
        return cached.data;
      } else {
        // Retornar perfil por defecto si no hay cache y está offline
        return {
          displayName: 'Usuario Offline',
          photoURL: '',
          runnerType: 'principiante',
          weeklyGoal: 25
        };
      }
    }

    try {
      const userSnap = await runInInjectionContext(this.injector, async () => {
        const userRef = doc(this.firestore, 'users', userId);
        return getDoc(userRef);
      });

      if (userSnap.exists()) {
        const profileData = userSnap.data();
        // Cachear los datos
        this.profileCache.set(userId, {
          data: profileData,
          timestamp: Date.now()
        });
        return profileData;
      } else {
        throw new Error('Perfil no encontrado');
      }
    } catch (error: unknown) {
      // Si hay error pero tenemos datos cacheados, usarlos
      if (cached) {
        return cached.data;
      }
      throw new Error('Error al cargar el perfil');
    }
  }

  async uploadProfilePhoto(userId: string, file: File): Promise<string> {
    try {
      const snapshot = await runInInjectionContext(this.injector, () => 
        uploadBytes(ref(this.storage, `profile-photos/${userId}`), file)
      );
      const downloadURL = await runInInjectionContext(this.injector, () => 
        getDownloadURL(snapshot.ref)
      );
      return downloadURL;
    } catch (error: unknown) {
      throw new Error('Error al subir la foto de perfil');
    }
  }

  private handleAuthError(error: unknown) {
    const authError = error as { code?: string, message: string };
    switch (authError.code) {
      case 'auth/email-already-in-use':
        return new Error('Este correo electrónico ya está registrado');
      case 'auth/invalid-email':
        return new Error('El correo electrónico no es válido');
      case 'auth/operation-not-allowed':
        return new Error('Operación no permitida');
      case 'auth/weak-password':
        return new Error('La contraseña es demasiado débil');
      case 'auth/wrong-password':
        return new Error('Contraseña incorrecta');
      case 'auth/user-not-found':
        return new Error('Usuario no encontrado');
      default:
        return new Error(authError.message);
    }
  }
}
