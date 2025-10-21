import { Injectable, inject, signal } from '@angular/core';
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User, authState } from '@angular/fire/auth';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);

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
