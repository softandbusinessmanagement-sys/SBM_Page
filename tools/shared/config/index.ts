// Firebase Configuration
// Keep values empty by default so the app does not silently connect to a placeholder project.
const envOrEmpty = (value?: string) => {
  if (!value) return '';
  const normalized = value.trim();
  return normalized && normalized.toLowerCase().startsWith('your_') ? '' : normalized;
};

export const firebaseConfig = {
  apiKey: envOrEmpty(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: envOrEmpty(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: envOrEmpty(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: envOrEmpty(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: envOrEmpty(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: envOrEmpty(import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: envOrEmpty(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
};

export const isFirebaseConfigured = () => {
  const requiredKeys: Array<keyof typeof firebaseConfig> = [
    'apiKey',
    'authDomain',
    'projectId',
    'appId',
  ];

  return requiredKeys.every((key) => firebaseConfig[key].length > 0);
};

// Application Configuration
export const appConfig = {
  appName: "SBM EXCELPRO",
  appDescription: "Suite de Herramientas Inteligentes para Excel y CSV",
  companyName: "SBM TECH E.I.R.L.",
  companyWebsite: "https://sbmtech.pe",
  supportEmail: "sbm.tech.eirl@gmail.com",
  supportPhone: "+51 973 012 326",
  
  // Pricing (in PEN - Peruvian Sol)
  pricing: {
    free: { id: 'free', name: 'Gratis', price: 0 },
    basic: { id: 'basic', name: 'Básico', price: 6.90 },
    premium: { id: 'premium', name: 'Premium', price: 11.90 },
    professional: { id: 'professional', name: 'Profesional', price: 19.90 },
  },
  
  // File Limits (in bytes)
  fileLimits: {
    free: 5 * 1024 * 1024, // 5MB
    basic: 15 * 1024 * 1024, // 15MB
    premium: 50 * 1024 * 1024, // 50MB
    professional: 100 * 1024 * 1024, // 100MB
  },
  
  // Daily Operation Limits
  operationLimits: {
    free: 5,
    basic: 50,
    premium: null, // Unlimited
    professional: null, // Unlimited
  },
  
  // Environment
  environment: import.meta.env.MODE || 'development',
  isProduction: import.meta.env.MODE === 'production',
  
  // API Endpoints
  api: {
    baseUrl: import.meta.env.VITE_API_URL || 'https://api.sbmtech.pe',
    version: '/v1',
  },
  
  // Culqi Configuration (for Peruvian payments)
  culqi: {
    publicKey: envOrEmpty(import.meta.env.VITE_CULQI_PUBLIC_KEY),
    baseUrl: 'https://api.culqi.com',
  },
  
  // Storage
  storage: {
    bucket: 'sbmdigital-apps',
    cdn: 'https://cdn.sbmtech.pe',
  },
};

// Feature Flags
export const featureFlags = {
  enableAnalytics: false,
  enablePWA: false,
  enableOfflineMode: false,
  enableSocialLogin: false,
  enablePeruvianPayments: false,
};

// Error Messages
export const errorMessages = {
  auth: {
    invalidEmail: 'El correo electrónico no es válido',
    userNotFound: 'No existe una cuenta con este correo electrónico',
    wrongPassword: 'La contraseña es incorrecta',
    emailAlreadyInUse: 'Este correo ya está en uso',
    operationNotAllowed: 'Esta operación no está permitida',
    weakPassword: 'La contraseña debe tener al menos 6 caracteres',
  },
  payments: {
    paymentFailed: 'El pago no se pudo procesar',
    cardDeclined: 'La tarjeta ha sido rechazada',
    invalidCard: 'Los datos de la tarjeta no son válidos',
    insufficientFunds: 'Fondos insuficientes',
  },
  files: {
    fileTooLarge: (size: number) => `El archivo es demasiado grande. Máximo: ${size}MB`,
    invalidFileType: 'Tipo de archivo no permitido',
    tooManyFiles: (max: number) => `Demasiados archivos. Máximo: ${max}`,
    processingError: 'Error al procesar el archivo',
  },
  subscription: {
    alreadySubscribed: 'Ya tienes una suscripción activa',
    subscriptionExpired: 'La suscripción ha expirado',
    cannotCancel: 'No se puede cancelar esta suscripción',
  },
};

export type AppConfig = typeof appConfig;
export type FirebaseConfig = typeof firebaseConfig;
