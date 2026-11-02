# EXCELPRO - Suite de Herramientas para Excel y CSV

![EXCELPRO Logo](https://img.icons8.com/color/96/000000/microsoft-excel-2019.png) **EXCELPRO**

> **Suite profesional de herramientas para procesamiento local de archivos Excel y CSV. 100% en el navegador, sin subir tus archivos a la nube.**

---

## 📌 Descripción

EXCELPRO es una **suite completa de 12 herramientas especializadas** para trabajar con archivos Excel (.xlsx, .xls) y CSV de manera profesional. Diseñada para contadores, administradores, estudiantes y profesionales que necesitan procesar datos de forma rápida, segura y eficiente.

Todas las operaciones se ejecutan **localmente en tu navegador**, garantizando que **tus archivos nunca abandonan tu computadora**. Usa la biblioteca [SheetJS (xlsx)](https://sheetjs.com/) para el procesamiento de datos.

---

## ✨ Funcionalidades

### 🗂️ **Fusión de Archivos**
| Herramienta | Descripción | Tipo |
|------------|-------------|------|
| **Unir Excel** | Combina múltiples archivos Excel en uno solo, con opción de incluir/excluir encabezados | Excel |
| **Unir CSV** | Combina múltiples archivos CSV en uno solo, con configuración de delimitador | CSV |

### 🔀 **División de Archivos**
| Herramienta | Descripción | Tipo |
|------------|-------------|------|
| **Dividir Excel** | Divide un archivo Excel por hojas o por cantidad de filas | Excel |
| **Dividir CSV** | Divide un archivo CSV en múltiples partes según filas | CSV |

### 🔄 **Conversión de Formatos**
| Herramienta | Descripción | Tipo |
|------------|-------------|------|
| **Excel a CSV** | Convierte archivos Excel a formato CSV con delimitador configurable | Excel → CSV |
| **CSV a Excel** | Convierte archivos CSV a formato Excel con nombre de hoja personalizable | CSV → Excel |

### 🧹 **Limpieza y Deduplicación**
| Herramienta | Descripción | Tipo |
|------------|-------------|------|
| **Deduplicar** | Elimina registros duplicados basados en columnas clave, con opción de mantener primera ocurrencia | Excel/CSV |
| **Limpiar Datos** | Limpieza avanzada: recortar espacios, normalizar texto (MAYÚSCULAS, minúsculas, Título), eliminar celdas vacías | Excel/CSV |

### 📊 **Análisis y Comparación**
| Herramienta | Descripción | Tipo |
|------------|-------------|------|
| **Comparar Excel** | Compara dos archivos Excel y encuentra diferencias, coincidencias y registros únicos | Excel |
| **Comparar CSV** | Compara dos archivos CSV con configuración de delimitador y columna clave | CSV |
| **Estadísticas** | Calcula suma, promedio, conteo, mínimo y máximo para columnas seleccionadas | Excel/CSV |

### ✅ **Validación Peruana**
| Herramienta | Descripción | Tipo |
|------------|-------------|------|
| **Validar RUC/DNI** | Valida formato de RUC (11 dígitos) y DNI (8 dígitos) en columnas de documentos | Excel/CSV |

---

## 💰 Planes de Suscripción

| Plan | Precio | Operaciones/Día | Operaciones/Semana | Operaciones/Mes | Archivos Máx. | Tamaño Máx./Archivo | Acceso Premium |
|------|--------|------------------|---------------------|-------------------|---------------|---------------------|----------------|
| **Gratis** | S/ 0.00 | 5 | 35 | 150 | 1 | 5 MB | ❌ |
| **Básico** | S/ 6.90 | 50 | 350 | 1,500 | 3 | 15 MB | ❌ |
| **Premium** | S/ 11.90 | ∞ | ∞ | ∞ | 10 | 50 MB | ✅ |
| **Profesional** | S/ 19.90 | ∞ | ∞ | ∞ | 20 | 100 MB | ✅ |

> ⚠️ **Nota:** Los contadores se reinician automáticamente cada día, semana y mes respectivamente.

---

## 🛠️ Tecnologías Utilizadas

- **Frontend:** HTML5 Semántico, CSS3 (Glassmorphism, Variables CSS)
- **JavaScript:** Vanilla JavaScript (ES6+), sin frameworks
- **Librerías:** [SheetJS (xlsx.js)](https://sheetjs.com/) v0.20+ (CDN)
- **Iconos:** [Font Awesome](https://fontawesome.com/) v6+ (CDN)
- **Fuentes:** [Google Fonts - Inter](https://fonts.google.com/specimen/Inter)
- **Persistencia:** localStorage (para estado de usuario y contadores)
- **Exportación:** Descarga directa de archivos (.xlsx, .csv)

---

## 🚀 Cómo Usar

### 1. **Acceso**
- Abre `tools/excelpro/index.html` en tu navegador
- La herramienta funciona completamente offline después de la primera carga

### 2. **Seleccionar Herramienta**
- Navega por las categorías: Fusión, División, Conversión, Limpieza, Análisis
- Haz clic en la herramienta que necesitas

### 3. **Cargar Archivos**
- **Arrastrar y soltar** archivos en el área designada
- O haz clic en "Seleccionar archivos" para usar el diálogo de archivo
- Soporta selección múltiple según la herramienta

### 4. **Configurar Opciones**
- Cada herramienta tiene opciones específicas:
  - Delimitadores (CSV)
  - Columnas clave (Deduplicación, Comparación)
  - Operaciones de limpieza
  - Números de filas para división

### 5. **Ejecutar y Descargar**
- Haz clic en el botón de acción (Unir, Dividir, Convertir, etc.)
- El resultado se descargará automáticamente
- Se incrementará tu contador de operaciones

---

## 📁 Estructura de Archivos

```
tools/excelpro/
├── index.html              # Página principal de la herramienta
├── README.md               # Este documento
├── config.json             # Configuración de la herramienta
├── assets/
│   ├── css/
│   │   └── style.css       # Estilos CSS (Glassmorphism)
│   └── js/
│       └── app.js          # Lógica principal de la aplicación
```

---

## 🎨 Características de la Interfaz

### Diseño Visual
- **Glassmorphism:** Efectos de vidrio esmerilado con blur y transparencias
- **Responsive:** 100% adaptable a móvil, tablet y desktop
- **Tema Oscuro/Claro:** Compatible con preferencias del sistema
- **Animaciones Suaves:** Transiciones fluidas entre estados

### Interactividad
- **Notificaciones:** Mensajes emergentes para éxito, advertencia y error
- **Arrastrar y Soltar:** Carga intuitiva de archivos
- **Vista Previa:** Previsualización de datos antes de procesar
- **Estado de Carga:** Indicadores visuales durante operaciones

### Navegación
- **Filtro por Categorías:** Filtra herramientas por tipo de operación
- **Historial:** Lista de archivos cargados
- **Statistics:** Contadores de operaciones diarias/semanales/mensuales

---

## 🔒 Privacidad y Seguridad

✅ **100% Local:** Todos los archivos se procesan en tu navegador
✅ **Sin Subida a la Nube:** Tus datos nunca abandonan tu dispositivo
✅ **Sin Backend:** No hay servidores ni bases de datos externas
✅ **Sin Registro Obligatorio:** Usa la versión gratuita sin crear cuenta
✅ **localStorage:** Solo se almacenan contadores y preferencias localmente

---

## 📊 Ejemplos de Uso

### Caso 1: Unir Facturas Mensuales
```
1. Abre la herramienta "Unir Excel"
2. Selecciona todos tus archivos de facturas (factura_enero.xlsx, factura_febrero.xlsx, ...)
3. Configura para incluir encabezados solo en el primer archivo
4. Descarga el archivo unificado: facturas_2024.xlsx
```

### Caso 2: Limpiar Base de Datos de Clientes
```
1. Abre la herramienta "Limpiar Datos"
2. Carga tu archivo clientes.xlsx
3. Selecciona: Recortar espacios, Normalizar a formato Título, Eliminar vacías
4. Descarga el archivo limpio: clientes_limpio.xlsx
```

### Caso 3: Validar Documentos de Proveedores
```
1. Abre la herramienta "Validar RUC/DNI"
2. Carga tu archivo proveedores.xlsx con columnas RUC y DNI
3. Ejecuta la validación
4. Descarga el archivo con columna adicional "Válido/Sí/No"
```

### Caso 4: Comparar Inventarios
```
1. Abre la herramienta "Comparar Excel"
2. Carga inventario_anterior.xlsx e inventario_actual.xlsx
3. Selecciona la columna "Código de Producto" como clave
4. Descarga el archivo de comparación con diferencias marcadas
```

---

## 🎯 Público Objetivo

- ✅ **Contadores y Asesores Tributarios** - Para procesamiento de información fiscal
- ✅ **Administradores** - Para gestión de datos empresariales
- ✅ **Estudiantes** - Para proyectos académicos
- ✅ **Analistas de Datos** - Para limpieza y transformación rápida
- ✅ **Emprendedores** - Para gestión de inventarios y clientes
- ✅ **Freelancers** - Para procesamiento de información de clientes

---

## 🌟 Ventajas Competitivas

| Característica | EXCELPRO | Otras Herramientas |
|----------------|----------|-------------------|
| **100% Local** | ✅ | ❌ (requieren subir archivos) |
| **Sin Registro** | ✅ | ❌ (requieren cuenta) |
| **Sin Límites** (Premium) | ✅ | ❌ (siempre con límites) |
| **12 Herramientas** | ✅ | ❌ (solo 1-2 por sitio) |
| **Soporte Peruano** | ✅ | ❌ (validación RUC/DNI) |
| **Diseño Profesional** | ✅ | ⚠️ |
| **Responsive** | ✅ | ⚠️ |

---

## 📈 Roadmap

### 🟢 Versión 1.0 (Actual)
- ✅ 12 herramientas funcionales
- ✅ Interfaz Glassmorphism
- ✅ Sistema de planes y límites
- ✅ Procesamiento local completo

### 🟡 Versión 1.1 (Próximo)
- [ ] Exportación a Google Sheets (vía enlace)
- [ ] Soporte para archivos .ods (OpenDocument)
- [ ] Validación de otros formatos peruanos (CE, etc.)
- [ ] Historia de operaciones

### 🔴 Versión 1.2 (Futuro)
- [ ] Procesamiento por lotes automatizado
- [ ] Integración con API de SUNAT (consulta de RUC)
- [ ] Plantillas predefinidas para diferentes usos
- [ ] Comparación de más de 2 archivos simultáneamente

---

## 🤝 Integración con SBM TOOLS

EXCELPRO es parte del ecosistema **SBM TOOLS** de [SBM TECH E.I.R.L.](https://sbmtech.pe)

**Herramientas Relacionadas:**
- 📄 **DOCUPRO** - Generador de documentos empresariales
- 📄 **PDFMASTER** - Suite de herramientas PDF
- 💰 **COTIZAPRO** - Generador de cotizaciones
- 📊 **CALCULAPRO** - Centro de calculadoras

---

## 📄 Licencia

**Propietario:** SBM TECH E.I.R.L. (Perú)
**Licencia:** Uso personal y comercial con suscripción
**Prohibido:** Redistribución, modificación sin autorización

---

## 🆘 Soporte

- **Documentación:** Este archivo README.md
- **Preguntas Frecuentes:** En desarrollo
- **Contacto:** soporte@sbmtech.pe
- **Versión:** 1.0.0
- **Última Actualización:** 2024

---

> **SBM TECH E.I.R.L.** - Software & Business Management Technologies
> *Soluciones tecnológicas para el éxito de tu negocio*

![SBM TECH](https://img.icons8.com/color/48/000000/gears.png) **Hecho en Perú con ❤️**
