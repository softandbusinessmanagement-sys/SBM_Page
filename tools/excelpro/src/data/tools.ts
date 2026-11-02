import { Tool } from '../types';

export const tools: Tool[] = [
  // Merge Category
  {
    id: 'merge-excel',
    name: 'Unir Excel',
    description: 'Combina múltiples archivos Excel en uno solo manteniendo todas las hojas.',
    icon: 'fas fa-layer-group',
    category: 'merge',
    operation: 'merge',
    isPremium: false,
    tags: ['unir', 'combinar', 'merge', 'multiple files'],
    popularity: 100,
  },
  {
    id: 'merge-sheets',
    name: 'Unir Hojas',
    description: 'Combina múltiples hojas de un mismo archivo Excel en una sola hoja.',
    icon: 'fas fa-file-alt',
    category: 'merge',
    operation: 'merge',
    isPremium: true,
    tags: ['hojas', 'sheets', 'consolidar'],
    popularity: 80,
  },
  
  // Split Category
  {
    id: 'split-by-rows',
    name: 'Dividir por Filas',
    description: 'Divide un archivo Excel en varios archivos según el número de filas especificado.',
    icon: 'fas fa-arrows-alt-v',
    category: 'split',
    operation: 'split',
    isPremium: false,
    tags: ['dividir', 'filas', 'split', 'rows'],
    popularity: 90,
  },
  {
    id: 'split-by-size',
    name: 'Dividir por Tamaño',
    description: 'Divide un archivo Excel en archivos más pequeños según el tamaño máximo especificado.',
    icon: 'fas fa-weight-hanging',
    category: 'split',
    operation: 'split',
    isPremium: true,
    tags: ['tamaño', 'size', 'partes'],
    popularity: 70,
  },
  {
    id: 'split-columns',
    name: 'Dividir Columnas',
    description: 'Separa un archivo Excel en múltiples archivos, cada uno con columnas específicas.',
    icon: 'fas fa-columns',
    category: 'split',
    operation: 'split-columns',
    isPremium: true,
    tags: ['columnas', 'dividir', 'extract'],
    popularity: 60,
  },
  
  // Convert Category
  {
    id: 'excel-to-csv',
    name: 'Excel a CSV',
    description: 'Convierte archivos Excel (XLSX, XLS) a formato CSV.',
    icon: 'fas fa-file-csv',
    category: 'convert',
    operation: 'convert-csv',
    isPremium: false,
    tags: ['convertir', 'csv', 'xlsx'],
    popularity: 95,
  },
  {
    id: 'csv-to-excel',
    name: 'CSV a Excel',
    description: 'Convierte archivos CSV a formato Excel (XLSX) con múltiples hojas si es necesario.',
    icon: 'fas fa-file-excel',
    category: 'convert',
    operation: 'convert-excel',
    isPremium: false,
    tags: ['csv', 'excel', 'convertir'],
    popularity: 85,
  },
  {
    id: 'excel-to-json',
    name: 'Excel a JSON',
    description: 'Convierte hojas de Excel a formato JSON para su uso en aplicaciones.',
    icon: 'fas fa-file-code',
    category: 'convert',
    operation: 'convert-excel',
    isPremium: true,
    tags: ['json', 'api', 'desarrolladores'],
    popularity: 75,
  },
  {
    id: 'json-to-excel',
    name: 'JSON a Excel',
    description: 'Convierte archivos JSON a formato Excel para su análisis.',
    icon: 'fas fa-code',
    category: 'convert',
    operation: 'convert-excel',
    isPremium: true,
    tags: ['json', 'importar', 'database'],
    popularity: 65,
  },
  
  // Clean Category
  {
    id: 'remove-duplicates',
    name: 'Eliminar Duplicados',
    description: 'Identifica y elimina filas duplicadas basadas en una o varias columnas.',
    icon: 'fas fa-trash-alt',
    category: 'clean',
    operation: 'remove-duplicates',
    isPremium: false,
    tags: ['duplicados', 'limpiar', 'deduplicate'],
    popularity: 88,
  },
  {
    id: 'clean-empty',
    name: 'Limpiar Celdas Vacías',
    description: 'Elimina filas o columnas que contienen celdas vacías.',
    icon: 'fas fa-broom',
    category: 'clean',
    operation: 'clean',
    isPremium: false,
    tags: ['vacías', 'limpiar', 'empty'],
    popularity: 82,
  },
  {
    id: 'trim-whitespace',
    name: 'Recortar Espacios',
    description: 'Elimina espacios al inicio y final de todas las celdas de texto.',
    icon: 'fas fa-scissors',
    category: 'clean',
    operation: 'clean',
    isPremium: false,
    tags: ['espacios', 'trim', 'formato'],
    popularity: 78,
  },
  {
    id: 'normalize-data',
    name: 'Normalizar Datos',
    description: 'Normaliza formatos de fechas, números, teléfonos y más según estándares peruanos.',
    icon: 'fas fa-magic',
    category: 'clean',
    operation: 'clean',
    isPremium: true,
    tags: ['normalizar', 'formato', 'estándar'],
    popularity: 72,
  },
  
  // Compare Category
  {
    id: 'compare-files',
    name: 'Comparar Archivos',
    description: 'Identifica diferencias entre dos archivos Excel o CSV.',
    icon: 'fas fa-exchange-alt',
    category: 'compare',
    operation: 'compare',
    isPremium: true,
    tags: ['comparar', 'diferencias', 'diff'],
    popularity: 70,
  },
  {
    id: 'find-differences',
    name: 'Encontrar Diferencias',
    description: 'Identifica qué registros están en un archivo pero no en otro.',
    icon: 'fas fa-search',
    category: 'compare',
    operation: 'compare',
    isPremium: true,
    tags: ['diferencias', 'registros', 'unique'],
    popularity: 68,
  },
  {
    id: 'merge-compare',
    name: 'Unir y Comparar',
    description: 'Combina dos archivos y destaca las diferencias entre ellos.',
    icon: 'fas fa-layer-group',
    category: 'compare',
    operation: 'compare',
    isPremium: true,
    tags: ['unir', 'comparar', 'merge diff'],
    popularity: 60,
  },
  
  // Analyze Category
  {
    id: 'statistics',
    name: 'Estadísticas Básicas',
    description: 'Genera estadísticas descriptivas de tus datos: promedio, suma, mínimo, máximo.',
    icon: 'fas fa-chart-bar',
    category: 'analyze',
    operation: 'analyze',
    isPremium: true,
    tags: ['estadísticas', 'análisis', 'resumen'],
    popularity: 85,
  },
  {
    id: 'data-distribution',
    name: 'Distribución de Datos',
    description: 'Analiza la distribución de valores en una columna específica.',
    icon: 'fas fa-chart-pie',
    category: 'analyze',
    operation: 'analyze',
    isPremium: true,
    tags: ['distribución', 'gráficos', 'histograma'],
    popularity: 75,
  },
  {
    id: 'column-analysis',
    name: 'Análisis de Columnas',
    description: 'Analiza cada columna de tu archivo: tipo de datos, valores únicos, nulos.',
    icon: 'fas fa-table',
    category: 'analyze',
    operation: 'analyze',
    isPremium: true,
    tags: ['columnas', 'análisis', 'profile'],
    popularity: 70,
  },
];

export const categories: { id: string; name: string; icon: string; description: string }[] = [
  {
    id: 'merge',
    name: 'Unir',
    icon: 'fas fa-layer-group',
    description: 'Combina múltiples archivos o hojas en uno solo',
  },
  {
    id: 'split',
    name: 'Dividir',
    icon: 'fas fa-columns',
    description: 'Separa archivos grandes en partes más manejables',
  },
  {
    id: 'convert',
    name: 'Convertir',
    icon: 'fas fa-exchange-alt',
    description: 'Transforma entre diferentes formatos de archivos',
  },
  {
    id: 'clean',
    name: 'Limpiar',
    icon: 'fas fa-broom',
    description: 'Prepara y optimiza tus datos',
  },
  {
    id: 'compare',
    name: 'Comparar',
    icon: 'fas fa-balance-scale',
    description: 'Identifica diferencias entre archivos',
  },
  {
    id: 'analyze',
    name: 'Analizar',
    icon: 'fas fa-chart-line',
    description: 'Extrae insights de tus datos',
  },
];

export const pricingPlans: { 
  id: string; 
  name: string; 
  price: number; 
  currency: string; 
  billingCycle: 'monthly' | 'yearly';
  features: string[];
  maxFiles: number | null;
  maxOperations: number | null;
  premiumTools: boolean;
  prioritySupport: boolean;
  popular?: boolean;
}[] = [
  {
    id: 'free',
    name: 'Gratis',
    price: 0,
    currency: 'S/',
    billingCycle: 'monthly',
    features: [
      'Acceso a 5 herramientas básicas',
      'Hasta 5 archivos por día',
      'Tamaño máximo: 10MB por archivo',
      'Marca de agua en descargas',
      'Soporte por email',
    ],
    maxFiles: 5,
    maxOperations: 5,
    premiumTools: false,
    prioritySupport: false,
  },
  {
    id: 'basic',
    name: 'Básico',
    price: 7.90,
    currency: 'S/',
    billingCycle: 'monthly',
    features: [
      'Acceso a todas las herramientas básicas',
      'Hasta 50 operaciones por día',
      'Tamaño máximo: 50MB por archivo',
      'Sin marca de agua',
      'Soporte prioritario por email',
    ],
    maxFiles: 50,
    maxOperations: 50,
    premiumTools: false,
    prioritySupport: false,
    popular: true,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 11.90,
    currency: 'S/',
    billingCycle: 'monthly',
    features: [
      'Acceso a TODAS las herramientas',
      'Operaciones ilimitadas',
      'Tamaño máximo: 100MB por archivo',
      'Sin marca de agua',
      'Exportación en múltiples formatos',
      'Soporte prioritario por email y WhatsApp',
      'Guardado de preferencias',
    ],
    maxFiles: null,
    maxOperations: null,
    premiumTools: true,
    prioritySupport: true,
  },
  {
    id: 'professional',
    name: 'Profesional',
    price: 19.90,
    currency: 'S/',
    billingCycle: 'monthly',
    features: [
      'Todo en Premium +',
      'Tamaño máximo: 500MB por archivo',
      'Procesamiento por lotes',
      'API de acceso (próximamente)',
      'Soporte telefónico',
      'Asesoría personalizada',
    ],
    maxFiles: null,
    maxOperations: null,
    premiumTools: true,
    prioritySupport: true,
  },
];

export const faq = [
  {
    question: '¿Necesito instalar algún programa?',
    answer: 'No. EXCELPRO funciona directamente en tu navegador web. No es necesario descargar ni instalar ningún software.',
  },
  {
    question: '¿Dónde se guardan mis archivos?',
    answer: 'Tus archivos se procesan localmente en tu navegador. No almacenamos tus datos en nuestros servidores, garantizando total privacidad.',
  },
  {
    question: '¿Cuál es el tamaño máximo de archivo que puedo procesar?',
    answer: 'Dependiendo de tu plan: Gratis (10MB), Básico (50MB), Premium (100MB), Profesional (500MB).',
  },
  {
    question: '¿Puedo usar EXCELPRO en mi teléfono?',
    answer: 'Sí. EXCELPRO está completamente optimizado para móviles y tablets. Puedes instalarlo como una app en tu dispositivo.',
  },
  {
    question: '¿Los resultados tienen marca de agua?',
    answer: 'Solo en el plan Gratis. Los planes de pago permiten descargar archivos sin marca de agua.',
  },
  {
    question: '¿Puedo cancelar mi suscripción en cualquier momento?',
    answer: 'Sí. Puedes cancelar tu suscripción en cualquier momento desde tu panel de cuenta.',
  },
  {
    question: '¿Aceptan pagos en Perú?',
    answer: 'Sí. Trabajamos con Culqi, Mercado Pago y otras pasarelas que aceptan tarjetas de crédito y débito peruanas.',
  },
  {
    question: '¿Ofrecen facturas?',
    answer: 'Sí. Para empresas, emitimos facturas electrónicas por todos los pagos.',
  },
];
