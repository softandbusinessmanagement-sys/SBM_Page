import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  User as FirebaseUser,
  UserCredential,
} from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { firebaseConfig, isFirebaseConfigured } from '../config';

const ensureFirebaseAuth = () => {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase no está configurado. Define las variables de entorno antes de activar la autenticación.');
  }

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  return auth;
};

// Initialize Firebase only when the app has real credentials configured.
const auth = isFirebaseConfigured() ? ensureFirebaseAuth() : null;

// Providers
const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();

// Types
export interface User {
  id: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  phoneNumber?: string | null;
  metadata: {
    creationTime: string;
    lastSignInTime: string;
  };
}

// Convert Firebase User to App User
const convertUser = (firebaseUser: FirebaseUser): User => {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
    emailVerified: firebaseUser.emailVerified,
    phoneNumber: firebaseUser.phoneNumber,
    metadata: {
      creationTime: firebaseUser.metadata.creationTime || '',
      lastSignInTime: firebaseUser.metadata.lastSignInTime || '',
    },
  };
};

// Authentication Service
export class AuthService {
  private static instance: AuthService;
  private currentUser: User | null = null;
  private listeners: ((user: User | null) => void)[] = [];

  private constructor() {
    if (!auth) {
      this.currentUser = null;
      return;
    }

    // Initialize auth state listener
    onAuthStateChanged(auth, (firebaseUser) => {
      this.currentUser = firebaseUser ? convertUser(firebaseUser) : null;
      this.notifyListeners();
    });
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Subscribe to auth state changes
  public subscribe(callback: (user: User | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(callback => callback(this.currentUser));
  }

  // Get current user
  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Check if user is authenticated
  public isAuthenticated(): boolean {
    return !!this.currentUser;
  }

  // Sign up with email and password
  public async signUpWithEmail(email: string, password: string): Promise<User> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    try {
      const userCredential: UserCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      return convertUser(userCredential.user);
    } catch (error: any) {
      const errorMap: Record<string, string> = {
        'auth/email-already-in-use': 'Este correo ya está en uso',
        'auth/invalid-email': 'El correo electrónico no es válido',
        'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres',
        'auth/operation-not-allowed': 'El registro con correo está deshabilitado',
      };
      const message = errorMap[error.code] || error.message || 'Error al registrarse';
      throw new Error(message);
    }
  }

  // Sign in with email and password
  public async signInWithEmail(email: string, password: string): Promise<User> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    try {
      const userCredential: UserCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      return convertUser(userCredential.user);
    } catch (error: any) {
      const errorMap: Record<string, string> = {
        'auth/user-not-found': 'No existe una cuenta con este correo',
        'auth/wrong-password': 'Contraseña incorrecta',
        'auth/invalid-email': 'El correo electrónico no es válido',
        'auth/user-disabled': 'Esta cuenta ha sido deshabilitada',
      };
      const message = errorMap[error.code] || error.message || 'Error al iniciar sesión';
      throw new Error(message);
    }
  }

  // Sign in with Google
  public async signInWithGoogle(): Promise<User> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    try {
      const userCredential: UserCredential = await signInWithPopup(
        auth,
        googleProvider
      );
      return convertUser(userCredential.user);
    } catch (error: any) {
      const message = error.message || 'Error al iniciar sesión con Google';
      throw new Error(message);
    }
  }

  // Sign in with Facebook
  public async signInWithFacebook(): Promise<User> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    try {
      const userCredential: UserCredential = await signInWithPopup(
        auth,
        facebookProvider
      );
      return convertUser(userCredential.user);
    } catch (error: any) {
      const message = error.message || 'Error al iniciar sesión con Facebook';
      throw new Error(message);
    }
  }

  // Sign out
  public async signOut(): Promise<void> {
    if (!auth) {
      return;
    }

    try {
      await signOut(auth);
    } catch (error: any) {
      console.error('Error signing out:', error);
      throw new Error('Error al cerrar sesión');
    }
  }

  // Reset password
  public async resetPassword(email: string): Promise<void> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    try {
      await auth.sendPasswordResetEmail(email);
    } catch (error: any) {
      const message = error.message || 'Error al enviar el correo de restablecimiento';
      throw new Error(message);
    }
  }

  // Update password
  public async updatePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    if (!this.currentUser) {
      throw new Error('No hay usuario autenticado');
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      // Re-authenticate user
      await signInWithEmailAndPassword(auth, user.email || '', currentPassword);
      
      // Update password
      await user.updatePassword(newPassword);
    } catch (error: any) {
      const message = error.message || 'Error al actualizar la contraseña';
      throw new Error(message);
    }
  }

  // Update profile
  public async updateProfile(profile: { displayName?: string; photoURL?: string }): Promise<void> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    if (!this.currentUser) {
      throw new Error('No hay usuario autenticado');
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      await user.updateProfile({
        displayName: profile.displayName,
        photoURL: profile.photoURL,
      });
    } catch (error: any) {
      const message = error.message || 'Error al actualizar el perfil';
      throw new Error(message);
    }
  }

  // Verify email
  public async verifyEmail(): Promise<void> {
    if (!auth) {
      throw new Error('La autenticación está deshabilitada porque Firebase no está configurado.');
    }

    if (!this.currentUser) {
      throw new Error('No hay usuario autenticado');
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      if (!user.emailVerified) {
        await user.sendEmailVerification();
      }
    } catch (error: any) {
      const message = error.message || 'Error al enviar el correo de verificación';
      throw new Error(message);
    }
  }
}

// Singleton instance
export const authService = AuthService.getInstance();

// Simplified exports for direct use
export const signInWithEmail = (email: string, password: string) => 
  authService.signInWithEmail(email, password);

export const signInWithGoogle = () => authService.signInWithGoogle();

export const signInWithFacebook = () => authService.signInWithFacebook();

export const signOutUser = () => authService.signOut();

export const getCurrentUser = () => authService.getCurrentUser();

export const isAuthenticated = () => authService.isAuthenticated();

export const updateProfile = (profile: { displayName?: string; photoURL?: string }) => 
  authService.updateProfile(profile);
