import { Injectable, inject, signal } from '@angular/core';
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User, authState, updateProfile as updateFirebaseProfile } from '@angular/fire/auth';
import { Firestore, doc, setDoc, updateDoc, getDoc } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { Observable, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private storage = inject(Storage);

  currentUser = signal<User | null>(null);
  readonly isAuthenticated$: Observable<boolean>;

  constructor() {
    // Observable de estado de autenticación
    this.isAuthenticated$ = authState(this.auth).pipe(
      map(user => !!user)
    );

    // Signal para el usuario actual
    this.auth.onAuthStateChanged((user) => {
      this.currentUser.set(user);
    });
  }

  async login(email: string, password: string) {
    try {
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      return userCredential.user;
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  async register(email: string, password: string, displayName: string) {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Create user document in Firestore
      await setDoc(doc(this.firestore, 'users', user.uid), {
        email,
        displayName,
        createdAt: new Date()
      });

      return user;
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  async logout() {
    try {
      await signOut(this.auth);
    } catch (error: any) {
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
    trainingZones?: any;
  }) {
    try {
      const userRef = doc(this.firestore, 'users', userId);
      await updateDoc(userRef, {
        ...data,
        updatedAt: new Date()
      });

      // Update Firebase Auth profile if displayName changed
      if (data.displayName && this.currentUser()) {
        await updateFirebaseProfile(this.currentUser()!, { displayName: data.displayName });
      }
    } catch (error: any) {
      throw new Error('Error al actualizar el perfil');
    }
  }

  async getProfile(userId: string) {
    try {
      const userRef = doc(this.firestore, 'users', userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        return userSnap.data();
      } else {
        throw new Error('Perfil no encontrado');
      }
    } catch (error: any) {
      throw new Error('Error al cargar el perfil');
    }
  }

  async uploadProfilePhoto(userId: string, file: File): Promise<string> {
    try {
      const storageRef = ref(this.storage, `profile-photos/${userId}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error: any) {
      throw new Error('Error al subir la foto de perfil');
    }
  }

  private handleAuthError(error: { code?: string, message: string }) {
    switch (error.code) {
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
        return new Error(error.message);
    }
  }
}
