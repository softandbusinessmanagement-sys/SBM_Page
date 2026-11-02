# Instrucciones para Ejecutar EXCELPRO Localmente

EXCELPRO funciona completamente en tu navegador, pero **no funcionará correctamente al abrir el archivo `index.html` directamente desde el explorador** (usando `file://`). Esto se debe a políticas de seguridad de los navegadores modernos que bloquean:
- Carga de recursos desde CDN cuando el origen es `file://`
- Ejecución de scripts de manera óptima

---

## 🚀 Opción 1: Usar un Servidor Web Local (Recomendado)

### Con Python 3 (Recomendado)

```bash
# Navega a la carpeta de EXCELPRO
cd /home/joseph/Escritorio/SBM_Tech/tools/excelpro

# Inicia el servidor web
python3 -m http.server 8000

# Abre en tu navegador
# http://localhost:8000
```

### Con Python 2 (Legacy)

```bash
cd /home/joseph/Escritorio/SBM_Tech/tools/excelpro
python -m SimpleHTTPServer 8000
# Abre: http://localhost:8000
```

### Con Node.js (npm http-server)

```bash
# Instalar http-server globalmente (si no lo tienes)
npm install -g http-server

# Navegar a la carpeta
cd /home/joseph/Escritorio/SBM_Tech/tools/excelpro

# Iniciar servidor
http-server -p 8000

# Abre: http://localhost:8000
```

### Con PHP

```bash
cd /home/joseph/Escritorio/SBM_Tech/tools/excelpro
php -S localhost:8000
# Abre: http://localhost:8000
```

---

## 🎯 Opción 2: Usar Recursos Locales (Sin Servidor)

Hemos configurado EXCELPRO para que funcione con recursos locales. Sin embargo, **algunos navegadores pueden seguir bloqueando ciertos recursos**. 

### Requisitos:
- El archivo `index.html` debe tener los paths correctos a los recursos locales
- Todos los archivos en `assets/vendor/` deben estar descargados

### Estructura de archivos necesarios:
```
tools/excelpro/
├── index.html
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── vendor/
│       ├── xlsx/
│       │   └── xlsx.full.min.js      # ~921KB
│       └── fontawesome/
│           └── all.min.css           # ~100KB
```

### Si aún no funciona desde `file://`:
1. **Usa Firefox** (es más permisivo con `file://` que Chrome/Edge)
2. **Habilita CORS localmente** en Chrome:
   ```bash
   # Cierra Chrome completamente
   # Luego ejecuta:
   google-chrome --disable-web-security --user-data-dir=/tmp/chrome-test
   ```
   ⚠️ **Advertencia:** Esto deshabilita la seguridad de Chrome temporalmente. No lo uses para navegación normal.

---

## ✅ Verificación de Funcionamiento

Una vez que el servidor esté corriendo o hayas abierto con Firefox:

1. **Abre** `http://localhost:8000` (o el path correspondiente)
2. **Deberías ver:**
   - Pantalla de carga con el logo de EXCELPRO
   - Interfaz con 12 herramientas disponibles
   - Categorías: Fusión, División, Conversión, Limpieza, Análisis
3. **Prueba una herramienta:**
   - Haz clic en "Unir Excel"
   - Carga un archivo Excel
   - Verifica que se procese correctamente

---

## 🐛 Solución de Problemas

### Problema 1: Página en blanco
**Causa:** Los archivos CSS o JS no se cargan
**Solución:**
- Verifica que el servidor esté corriendo
- Abre la consola del navegador (F12 → Console)
- Revisa errores de 404 (archivos no encontrados)
- Asegúrate de que los paths sean correctos

### Problema 2: SheetJS no funciona
**Causa:** El archivo xlsx.full.min.js no se cargó
**Solución:**
- Verifica que el archivo exista en `assets/vendor/xlsx/xlsx.full.min.js`
- Revisa que tenga ~921KB (no 146 bytes)
- Si es pequeño, descárgalo nuevamente:
  ```bash
  curl -s -o assets/vendor/xlsx/xlsx.full.min.js "https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js"
  ```

### Problema 3: Iconos de Font Awesome no aparecen
**Causa:** El CSS de Font Awesome no se cargó
**Solución:**
- Verifica que exista `assets/vendor/fontawesome/all.min.css` (~100KB)
- Descárgalo nuevamente si es necesario:
  ```bash
  curl -s -o assets/vendor/fontawesome/all.min.css "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
  ```

### Problema 4: Error "XLSX is not defined"
**Causa:** SheetJS no se cargó antes que app.js
**Solución:**
- Asegúrate de que el `<script>` de xlsx.full.min.js esté **antes** que el de app.js
- En index.html, el orden debe ser:
  ```html
  <script src="assets/vendor/xlsx/xlsx.full.min.js"></script>
  <script src="assets/js/app.js"></script>
  ```

---

## 📡 Opción 3: Despliegue en un Servidor Web

Si quieres acceder a EXCELPRO desde cualquier dispositivo:

### Con Nginx/Apache
Copia la carpeta `tools/excelpro` a tu servidor web:
```bash
# Ejemplo con Nginx
cp -r tools/excelpro/ /var/www/html/excelpro

# Luego accede a:
# http://tudominio.com/excelpro/
```

### Con Cloudflare Pages / GitHub Pages
1. Sube el código a un repositorio
2. Configura el despliegue automático
3. EXCELPRO estará disponible en tu URL personalizada

---

## 🔄 Opción 4: Crear un Acceso Directo (Windows)

Si no quieres usar la terminal cada vez:

1. Crea un archivo `run_excelpro.bat`:
```bat
@echo off
cd /D %~dp0
python -m http.server 8000
```

2. Crea un acceso directo al archivo .bat
3. Ejecútalo para iniciar el servidor automáticamente

---

## 📋 Resumen

| Método | Requiere Servidor | Funciona en Chrome | Funciona en Firefox | Recomendado |
|--------|-------------------|---------------------|---------------------|-------------|
| Python 3 | ✅ Sí | ✅ Sí | ✅ Sí | ✅ **Sí** |
| Node.js | ✅ Sí | ✅ Sí | ✅ Sí | ✅ Sí |
| PHP | ✅ Sí | ✅ Sí | ✅ Sí | ✅ Sí |
| Recursos Locales | ❌ No | ⚠️ Parcial | ✅ Sí | ❌ No |
| Chrome --disable-web-security | ❌ No | ✅ Sí | ✅ Sí | ⚠️ Solo prueba |

**Recomendación:** Usa **Python 3** o **Node.js** para el desarrollo local. Es la forma más confiable y segura.

---

## 💡 Tips Adicionales

1. **Limpia la caché** del navegador si haces cambios en los archivos
2. **Usa el modo incógnito** para evitar conflictos con extensiones
3. **Prueba en diferentes navegadores** (Firefox suele ser más permisivo)
4. **Verifica la consola** (F12 → Console) para ver errores de carga

---

**¡Listo! EXCELPRO debería funcionar correctamente ahora.** 🎉

Si tienes algún problema, revisa los errores en la consola del navegador y asegúrate de que todos los archivos estén en su lugar correcto.
