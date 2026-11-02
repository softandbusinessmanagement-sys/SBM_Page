// Firebase Configuration
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "YOUR_API_KEY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "YOUR_AUTH_DOMAIN",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "YOUR_PROJECT_ID",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "YOUR_STORAGE_BUCKET",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "YOUR_SENDER_ID",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "YOUR_APP_ID",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "YOUR_MEASUREMENT_ID",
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
    basic: { id: 'basic', name: 'Básico', price: 7.90 },
    premium: { id: 'premium', name: 'Premium', price: 11.90 },
    professional: { id: 'professional', name: 'Profesional', price: 19.90 },
  },
  
  // File Limits (in bytes)
  fileLimits: {
    free: 10 * 1024 * 1024, // 10MB
    basic: 50 * 1024 * 1024, // 50MB
    premium: 100 * 1024 * 1024, // 100MB
    professional: 500 * 1024 * 1024, // 500MB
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
    publicKey: import.meta.env.VITE_CULQI_PUBLIC_KEY || "YOUR_CULQI_PUBLIC_KEY",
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
  enableAnalytics: true,
  enablePWA: true,
  enableOfflineMode: true,
  enableSocialLogin: true,
  enablePeruvianPayments: true,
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
