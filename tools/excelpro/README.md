# SBM EXCELPRO

> **Suite de Herramientas Inteligentes para Excel y CSV**

EXCELPRO es una aplicación web profesional desarrollada por **SBM TECH E.I.R.L.** que permite procesar archivos Excel (XLSX, XLS) y CSV directamente en el navegador, sin necesidad de instalar programas adicionales.

## 📌 Características Principales

### ✅ Procesamiento Local
- Tus archivos se procesan directamente en tu navegador
- **Máxima privacidad**: No almacenamos tus datos en nuestros servidores
- Velocidad optimizada para archivos grandes

### 📊 Herramientas Disponibles

#### 🔗 **Unir**
- Unir múltiples archivos Excel en uno solo
- Unir múltiples hojas de un mismo archivo
- Consolidar datos de diferentes fuentes

#### ➗ **Dividir**
- Dividir archivos por número de filas
- Dividir por tamaño máximo
- Dividir columnas específicas

#### ↔️ **Convertir**
- Excel a CSV
- CSV a Excel
- Excel a JSON
- JSON a Excel

#### 🧹 **Limpiar**
- Eliminar filas duplicadas
- Limpiar celdas vacías
- Recortar espacios en blanco
- Normalizar formatos

#### 🔍 **Comparar**
- Comparar dos archivos Excel/CSV
- Encontrar diferencias entre archivos
- Identificar registros únicos

#### 📈 **Analizar**
- Estadísticas básicas (promedio, suma, mínimo, máximo)
- Distribución de datos
- Análisis de columnas

## 🚀 Tecnologías Utilizadas

| Categoría | Tecnología |
|-----------|------------|
| **Frontend** | React 18 + TypeScript |
| **UI Framework** | Tailwind CSS |
| **Build Tool** | Vite 5 |
| **State Management** | Zustand |
| **Animaciones** | Framer Motion |
| **Excel Processing** | SheetJS (xlsx) |
| **CSV Processing** | Papa Parse |
| **Autenticación** | Firebase Auth |
| **Base de Datos** | Firebase Firestore |
| **Almacenamiento** | Firebase Storage |
| **Iconos** | Lucide React + Font Awesome |
| **PWA** | Vite PWA Plugin |

## 📁 Estructura del Proyecto

```
excelpro/
├── public/                          # Assets estáticos
│   ├── excelpro-icon.svg           # Icono de la app
│   └── manifest.json               # PWA Manifest
│
├── src/
│   ├── components/                 # Componentes reutilizables
│   │   ├── FileDropZone.tsx         # Zona de arrastre de archivos
│   │   ├── FeatureCard.tsx          # Tarjeta de características
│   │   ├── LoadingScreen.tsx        # Pantalla de carga
│   │   ├── ToolCard.tsx             # Tarjeta de herramienta
│   │   ├── ToolGrid.tsx             # Grid de herramientas
│   │   └── CTASection.tsx           # Sección de llamado a la acción
│   │
│   ├── data/                       # Datos estáticos
│   │   └── tools.ts                 # Definición de herramientas
│   │
│   ├── pages/                      # Páginas
│   │   ├── HomePage.tsx             # Página principal
│   │   ├── ToolsPage.tsx            # Lista de herramientas
│   │   ├── ProcessPage.tsx          # Procesamiento de archivos
│   │   ├── ToolDetailPage.tsx       # Detalle de herramienta
│   │   ├── PricingPage.tsx          # Planes y precios
│   │   ├── AccountPage.tsx          # Panel de cuenta
│   │   ├── LoginPage.tsx            # Inicio de sesión
│   │   └── NotFoundPage.tsx         # Página 404
│   │
│   ├── services/                   # Servicios
│   │   └── excelService.ts          # Lógica de procesamiento Excel
│   │
│   ├── styles/                     # Estilos
│   │   └── index.css                # Estilos globales
│   │
│   ├── types/                       # Tipos TypeScript
│   │   └── index.ts                 # Definiciones de tipos
│   │
│   ├── utils/                       # Utilidades
│   ├── hooks/                       # Hooks personalizados
│   ├── App.tsx                      # Componente principal
│   └── main.tsx                     # Punto de entrada
│
├── shared/                         # Código compartido con otros productos
│   ├── auth/                        # Autenticación
│   │   ├── authService.ts           # Servicio de autenticación
│   │   └── useAuth.ts               # Hook de autenticación
│   │
│   ├── subscriptions/              # Suscripciones
│   │   ├── subscriptionService.ts   # Servicio de suscripciones
│   │   └── useSubscription.ts        # Hook de suscripciones
│   │
│   ├── config/                     # Configuración
│   │   └── index.ts                 # Configuración de la app
│   │
│   └── ui/                          # Componentes UI compartidos
│
├── .env.example                    # Variables de entorno de ejemplo
├── .gitignore                      # Ignorar archivos
├── index.html                      # HTML principal
├── package.json                    # Dependencias
├── tailwind.config.js              # Configuración Tailwind
├── postcss.config.js               # Configuración PostCSS
├── tsconfig.json                   # Configuración TypeScript
├── vite.config.ts                  # Configuración Vite
└── README.md                       # Este archivo
```

## 🛠️ Configuración Inicial

### 1. Clonar el Repositorio

```bash
cd /home/joseph/Escritorio/SBM_Tech
git clone <repository-url> tools/excelpro
```

### 2. Instalar Dependencias

```bash
cd tools/excelpro
npm install
```

### 3. Configurar Variables de Entorno

Copia el archivo `.env.example` a `.env` y completa las variables:

```bash
cp .env.example .env
# Edita .env con tus credenciales
```

Necesitas configurar:
- **Firebase**: `VITE_FIREBASE_*` (Api Key, Auth Domain, Project ID, etc.)
- **Culqi**: `VITE_CULQI_PUBLIC_KEY` (para pagos en Perú)

### 4. Iniciar el Proyecto

```bash
npm run dev
```

La aplicación estara disponible en `http://localhost:3001`

## 🎯 Planes y Precios

| Plan | Precio | Características |
|------|--------|----------------|
| **Gratis** | S/ 0 | 5 herramientas básicas, 5 operaciones/día, hasta 10MB por archivo |
| **Básico** | S/ 7.90/mes | Todas las herramientas básicas, 50 operaciones/día, hasta 50MB |
| **Premium** | S/ 11.90/mes | Todas las herramientas + Premium, ilimitado, hasta 100MB |
| **Profesional** | S/ 19.90/mes | Todo Premium + procesamiento por lotes, hasta 500MB |

## 📊 Arquitectura

### 🏗️ PWA (Progressive Web App)
EXCELPRO está configurado como una PWA:
- Se puede instalar en el escritorio o móvil
- Funciona offline (con limitaciones)
- Actualizaciones automáticas

### 🔒 Autenticación
- Firebase Auth para autenticación
- Soporte para Email/Password, Google, Facebook
- Gestión de sesiones persistentes

### 💳 Suscripciones
- Firestore para almacenar información de suscripciones
- Integración con pasarelas de pago peruanas (Culqi, Mercado Pago)
- Verificación de accesos y límites

### 📦 Procesamiento de Archivos
- **SheetJS (xlsx)**: Lectura y escritura de archivos Excel
- **Papa Parse**: Procesamiento de CSV
- Procesamiento 100% en el navegador (sin backend)

## 🚀 Despliegue

### Opción 1: Cloudflare Pages (Recomendado)

1. Configura el proyecto en Cloudflare Pages
2. Usa el comando de build:

```bash
npm run build
```

3. La salida estará en la carpeta `dist/`

### Opción 2: Vercel

```bash
npm run build
vercel --prod
```

### Opción 3: Netlify

```bash
npm run build
netlify deploy --prod
```

## 📝 API Reference

### Procesamiento de Archivos

```typescript
import { processExcelFiles, downloadResult } from './services/excelService';

const result = await processExcelFiles({
  operation: 'merge',
  files: [fileData1, fileData2],
});

if (result.success) {
  downloadResult(result);
}
```

### Operaciones Disponibles

```typescript
| Operación | Descripción |
|-----------|-------------|
| 'merge' | Unir archivos |
| 'split' | Dividir por filas |
| 'remove-duplicates' | Eliminar duplicados |
| 'compare' | Comparar archivos |
| 'convert-csv' | Excel a CSV |
| 'convert-excel' | CSV a Excel |
| 'clean' | Limpiar celdas |
```

## 🤖 Integración con SBM TECH

EXCELPRO es parte del ecosistema **SBM TOOLS** de SBM TECH E.I.R.L.

### líneas de Productos
1. **SBM Solutions**: Desarrollo de software a medida
2. **SBM Tools**: Herramientas digitales propias (EXCELPRO, DOCUPRO, PDFMASTER, etc.)
3. **SBM Enterprise**: Soluciones empresariales especializadas

### En el Sitio Web Principal
El sitio web de SBM TECH en `index.html` ya incluye referencias a EXCELPRO como una herramienta en desarrollo.

## 🔧 Personalización

### Temas
EXCELPRO soporta temas claro y oscuro (por defecto: oscuro)

### Idioma
Soporte para español (es) e inglés (en)

### Personalización de Marcas
Para el plan Profesional:
- Logo personalizado
- Colores corporativos
- Mensajes personalizados

## 🐛 Solución de Problemas

### Problemas Comunes

1. **Los archivos no se procesan**
   - Verifica que los archivos no excedan el límite de tamaño
   - Asegúrate de estar usando los formatos soportados (XLSX, XLS, CSV)

2. **Error de autenticación**
   - Verifica que las credenciales de Firebase sean correctas
   - Asegúrate de que la configuración de CORS esté correctamente configurada

3. **Errores de pago**
   - Verifica que las claves de Culqi sean correctas
   - Asegúrate de que el dominio esté registrado en Culqi

### Depuración

```bash
# Iniciar en modo desarrollo
npm run dev

# Verificar las dependencias
npm ls

# Verificar la configuración
cat .env
```

## 📞 Soporte

Para soporte técnico, contacta a:

- **Email**: sbm.tech.eirl@gmail.com
- **WhatsApp**: +51 973 012 326
- **Sitio Web**: https://sbmtech.pe

## 📜 Licencia

EXCELPRO es propiedad de **SOFTWARE & BUSINESS MANAGEMENT TECHNOLOGIES E.I.R.L. (SBM TECH)**.

Copyright © 2026 SBM TECH E.I.R.L.

## 🎉 Próximos Pasos

1. **Completar la integración con Culqi** para pagos recurrentes
2. **Desarrollar DOCUPRO** (generador de documentos)
3. **Desarrollar PDFMASTER** (gestión de PDF)
4. **Crear panel de administración** para gestionar usuarios y suscripciones
5. **Implementar sistema de referidos**
6. **Optimizar SEO** para cada herramienta

---

**Hecho con ❤️ en Huancayo, Perú 🇵🇪**

SBM TECH - Software & Business Management Technologies E.I.R.L.
