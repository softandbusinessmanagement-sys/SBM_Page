import { getApp, getApps, initializeApp } from 'firebase/app';
import { firebaseConfig, isFirebaseConfigured } from './config';

export const getFirebaseApp = () => {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase no está configurado. Define las variables de entorno antes de activar la autenticación.');
  }

  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
};
