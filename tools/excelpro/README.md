# EXCELPRO - Suite de Herramientas para Excel y CSV

Suite completa de **12 herramientas** para procesar, transformar y analizar archivos Excel y CSV directamente en tu navegador. **100% local**, sin servidores, sin subidas a la nube.

## 📁 Estructura

```
tools/excelpro/
├── index.html              # Aplicación principal
├── test.html               # Prueba de carga de SheetJS
├── servidor.py             # Servidor local (Python)
├── INSTRUCCIONES.txt       # Guía de uso
├── README.md               # Este archivo
└── assets/
    └── js/
        └── xlsx.full.min.js  # Librería SheetJS (945KB)
```

## 🚀 Cómo usar

### Opción 1: Firefox (Recomendado)
Firefox permite cargar recursos desde `file://` sin bloqueos.

```
Abre: file:///home/joseph/Escritorio/SBM_Tech/tools/excelpro/index.html
```

### Opción 2: Chrome con servidor local
Chrome bloquea recursos desde `file://`. Usa un servidor local:

```bash
cd /home/joseph/Escritorio/SBM_Tech/tools/excelpro
python3 -m http.server 8000
# Abre: http://localhost:8000
```

O usa el servidor incluido:

```bash
cd /home/joseph/Escritorio/SBM_Tech/tools/excelpro
python3 servidor.py
# Abre: http://localhost:8000
```

## ⚙️ Herramientas Disponibles

### 📊 Fusión (2)
- **Unir Excel**: Combina múltiples archivos Excel en uno solo
- **Unir CSV**: Combina múltiples archivos CSV en uno solo

### 📦 División (2)
- **Dividir Excel**: Separa hojas o filas y descarga las partes juntas en un ZIP
- **Dividir CSV**: Separa un CSV grande y descarga las partes juntas en un ZIP

### 🔄 Conversión (2)
- **Excel a CSV**: Convierte hojas a CSV; si genera varios, los entrega en un ZIP
- **CSV a Excel**: Convierte archivos CSV a formato Excel

### 🧹 Limpieza (2)
- **Deduplicar**: Elimina registros duplicados de Excel o CSV
- **Limpiar Datos**: Recorta espacios, normaliza texto (mayúsculas/minúsculas)

### 🔍 Análisis (3)
- **Comparar Excel**: Encuentra diferencias entre dos archivos Excel
- **Comparar CSV**: Encuentra diferencias entre dos archivos CSV
- **Estadísticas**: Calcula sumas, promedios, conteos, mínimos, máximos

### ✅ Validación (1)
- **Validar RUC/DNI**: Valida formato de documentos peruanos (RUC: 11 dígitos, DNI: 8 dígitos)

## Acceso y límites técnicos

Todas las herramientas están habilitadas sin planes, cuotas diarias ni límites por cantidad de archivos seleccionados en operaciones por lote. Los archivos se procesan localmente y cada uno tiene un límite técnico de 100 MB para reducir el riesgo de agotar la memoria del navegador.

## 🛡️ Privacidad

- ✅ **100% Local**: Todos los cálculos ocurren en tu navegador
- ✅ **Sin Subidas**: Ningún archivo es enviado a internet
- ✅ **Sin Servidores**: No se requiere conexión a internet (excepto para cargar SheetJS en Chrome con servidor local)
- ✅ **Sin Rastreo**: No se recopilan datos de uso

## 📦 Requisitos

- Navegador moderno (Firefox, Chrome, Edge, Brave)
- Para `file://` en Chrome: Usar servidor local o extensión que permita CORS
- Firefox: Funciona directamente con `file://`

## 🔧 Desarrollador

- **Librería**: [SheetJS (xlsx)](https://sheetjs.com/) v0.20.2
- **Tamaño total**: ~950KB (SheetJS) + ~47KB (HTML) = ~1MB
- **JavaScript**: Vanilla JS (sin frameworks)
- **CSS**: Inline (sin dependencias externas)

## 🎯 Características

- Interfaz intuitiva y responsive
- Arrastrar y soltar archivos
- Previsualización de resultados
- Descarga automática de resultados
- Estadísticas de uso integradas
- Contadores de actividad informativos, sin cuotas de uso
- Notificaciones visuales

## 🐞 Solución de Problemas

### No carga en Chrome
**Problema**: Chrome bloquea la carga de recursos desde `file://`

**Soluciones**:
1. Usa Firefox
2. Ejecuta un servidor local:
   ```bash
   python3 -m http.server 8000
   # Abre http://localhost:8000
   ```
3. Usa la extensión "Web Server for Chrome" o "Live Server" en VSCode

### SheetJS no se carga
- Verifica que `assets/js/xlsx.full.min.js` exista
- Verifica la consola del navegador (F12) para ver errores
- Prueba con el archivo `test.html` para diagnosticar

### No se puede procesar un archivo
- Comprueba que sea un archivo XLSX, XLS o CSV válido
- Los archivos de más de 100 MB superan el límite técnico del procesamiento local
- Prueba con un archivo más pequeño si el dispositivo no dispone de memoria suficiente

## 📊 Estadísticas

- Operaciones hoy: Se reinicia cada día
- Operaciones esta semana: Se reinicia los lunes
- Operaciones este mes: Se reinicia el día 1 de cada mes

Puedes reiniciar manualmente con el botón "🔄 Reiniciar" en la sección de estadísticas.

---

**Desarrollado por**: SBM TECH E.I.R.L.
**Versión**: 1.0.0
**Fecha**: Noviembre 2024
