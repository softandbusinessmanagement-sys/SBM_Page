# DOCUPRO

> **Generador Inteligente de Documentos Empresariales**
> Parte de la suite SBM Tools - Producto #2

## 📋 Descripción

DOCUPRO es una herramienta profesional para crear documentos empresariales de manera rápida y sencilla. Diseñada para emprendedores y pequeñas empresas que necesitan generar cotizaciones, proformas, órdenes de servicio, contratos, cartas y certificados sin depender de costosos software o conocimiento técnico.

## ✨ Características

### 🎯 Tipos de Documentos Disponibles

| Tipo | Descripción | Plan Requerido |
|------|-------------|----------------|
| **Cotización** | Creación de cotizaciones profesionales con ítems, subtotales, IGV y totales | Gratis |
| **Proforma** | Documentos proforma para clientes | Gratis |
| **Orden de Servicio** | Órdenes de servicio detalladas | Gratis |
| **Contrato** | Contratos personalizables con cláusulas | Premium |
| **Carta** | Cartas formales y casuales | Premium |
| **Certificado** | Certificados profesionales | Premium |

### 🎨 Plantillas Disponibles

- **Clásica**: Diseño tradicional y profesional
- **Moderna**: Estilo contemporáneo y elegante
- **Ejecutiva**: Para documentos de alto nivel (Premium)
- **Legal**: Optimizada para contratos
- **Formal**: Para cartas oficiales
- **Elegante**: Para certificados especiales
- **Simple**: Minimalista y directa

### 🚀 Funcionalidades Clave

1. **Interfaz Intuitiva**: Selección visual de tipos de documento
2. **Generación de PDF**: Exportación instantánea a PDF con jsPDF
3. **Información de Empresa**: Guarda y reutiliza los datos de tu empresa
4. **Personalización Total**: Adapta cada documento a tus necesidades
5. **Vista Previa**: Visualiza el documento antes de descargarlo
6. **Descarga Directa**: Guarda el PDF en tu computadora

## 💰 Modelos de Suscripción

| Plan | Precio | Documentos Mensuales | Plantillas | Tipos de Documentos |
|------|--------|---------------------|------------|---------------------|
| **Gratis** | S/ 0.00 | 3 | 2 | Cotización, Proforma, Orden de Servicio |
| **Básico** | S/ 7.90/mes | 30 | 4 | Funciones sujetas al plan |
| **Premium** | S/ 12.90/mes | Ilimitados | 6 | Todos los tipos |
| **Empresarial** | S/ 24.90/mes | Ilimitados | 8 | Todos + Plantillas personalizadas |

> Los precios son referenciales. El pago y la activación de planes Premium no están habilitados en esta versión. El plan Gratis permite hasta 3 documentos por mes en este navegador.

## 🛠️ Requisitos

- Navegador web moderno (Chrome, Firefox, Edge, Safari)
- Conexión a internet para cargar jsPDF y sus complementos desde CDN
- Espacio de almacenamiento local para guardar preferencias

## 📦 Instalación

### Uso Local

1. Clona el repositorio o descarga los archivos
2. Abre el archivo `index.html` en tu navegador
3. ¡Listo! Puedes empezar a crear documentos

### Uso en Producción

```bash
# Copiar archivos a tu servidor web
cp -r docupro/ /var/www/html/sbm-tools/

# Asegurarte de que los archivos sean accesibles
chmod -R 755 /var/www/html/sbm-tools/
```

## 📂 Estructura de Archivos

```
docupro/
├── index.html          # Página principal
├── assets/
│   ├── css/
│   │   └── style.css   # Estilos principales
│   ├── js/
│   │   └── app.js      # Lógica principal
│   └── images/
│       └── logo.png    # Logo de DOCUPRO
└── README.md           # Este archivo
```

## 🎯 Uso

### 1. Seleccionar Tipo de Documento

Haz clic en la tarjeta del tipo de documento que deseas crear. Los documentos premium requieren un plan de pago.

### 2. Completar el Formulario

- **Información de la Empresa**: Datos de tu empresa (se guardan automáticamente)
- **Información del Cliente**: Datos del destinatario
- **Detalles del Documento**: Specificaciones según el tipo de documento
- **Ítems/Contenido**: Información principal del documento
- **Plantilla**: Selecciona el diseño visual

### 3. Generar y Descargar

Haz clic en "Generar [Tipo de Documento]" para crear el PDF. Revisa la vista previa y descárgalo.

## 💡 Consejos

1. **Guarda la información de tu empresa**: Los datos se guardan automáticamente en tu navegador
2. **Usa números de documento secuenciales**: COT-001, COT-002, etc.
3. **Personaliza las plantillas**: Cada plantilla tiene un diseño único
4. **Revisa la vista previa**: Asegúrate de que todo se vea bien antes de descargar

## 🔧 Personalización

### Agregar Nuevos Tipos de Documentos

1. Agrega un nuevo botón en `index.html`
2. Crea una nueva función en `app.js` para el formulario
3. Implementa la generación de PDF para ese tipo

### Modificar Plantillas

Edita el objeto `getTemplateColors()` en `app.js` para cambiar los colores de cada plantilla.

## 🎨 Customización Visual

Modifica el archivo `assets/css/style.css` para personalizar:
- Colores del tema
- Fuentes
- Tamaños de los elementos
- Diseño de las tarjetas

## 📄 Ejemplo de Cotización

```
Empresa: SBM TECH E.I.R.L.
RUC: 20123456789

Cliente: Juan Pérez
RUC: 12345678

Cotización N°: COT-001
Fecha: 15/10/2024

Ítems:
- Desarrollo de página web: 1 x S/ 2500.00 = S/ 2500.00
- Hosting por 1 año: 1 x S/ 300.00 = S/ 300.00

Subtotal: S/ 2800.00
IGV (18%): S/ 504.00
Total: S/ 3304.00
```

## 🚀 Integración con SBM Tools

DOCUPRO es parte de la suite SBM Tools que incluye:
- [EXCELPRO](https://github.com/SBM-Tech/SBM_Tech/tree/main/tools/excelpro) - Herramientas avanzadas de Excel
- **DOCUPRO** - Generador de documentos empresariales
- [PDFMASTER](https://github.com/SBM-Tech/SBM_Tech/tree/main/tools/pdfmaster) - Gestión de PDFs
- COTIZAPRO - Sistema de cotizaciones
- CALCULAPRO - Calculadoras especializadas

## 📞 Soporte

- **Correo**: soporte@sbmtech.pe
- **Teléfono**: +51 973 012 326
- **Sitio Web**: https://www.sbmtech.pe

## 📜 Licencia

MIT License - Copyright (c) 2024 SBM TECH E.I.R.L.

## 🤝 Colaboradores

- Joseph Eduardo Huatuco - Desarrollador Principal

---

**Versión**: 1.0.0  
**Fecha de Lanzamiento**: Octubre 2024  
**Estado**: ✅ Completo y Funcional
