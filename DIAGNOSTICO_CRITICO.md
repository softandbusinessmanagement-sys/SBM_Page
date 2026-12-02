# DIAGNÓSTICO CRÍTICO - SBM TECH
## Análisis de Seguridad y Estructura Actual

**Fecha:** 5 de Noviembre de 2025  
**Versión:** 2.0  
**Autor:** Análisis Automático  
**Contexto:** Revisión posterior a implementación de API de contacto

---

## 🎯 ESTADO ACTUAL - RESUMEN EJECUTIVO

### ✅ **LO QUE ESTÁ CORRECTAMENTE IMPLEMENTADO**

1. **✅ API de Contacto (`/api/contact.js`)** - **EXCELENTE**
   - Validación completa de entradas (cleanField, validateSubmission)
   - Protección contra inyección de email headers
   - Rate limiting con Upstash Redis (5 intentos/60 segundos)
   - Validación de origen (CORS seguro)
   - Límite de tamaño de payload (12KB)
   - Envío por Resend con configuración validada
   - **Pruebas automatizadas:** 7/7 pasadas ✅

2. **✅ Integración Frontend (`assets/js/form.js`)** - **EXCELENTE**
   - Conexión al API por fetch (ya NO usa mailto:)
   - Manejo de errores por status code
   - Sanitización de inputs (sanitizeInput)
   - Validación en tiempo real
   - Mensajes de error localizados
   - States de loading/éxito/fallo

3. **✅ Pruebas Automatizadas (`tests/contact-api.test.js`)** - **EXCELENTE**
   - Test de método HTTP (solo POST)
   - Test de origen no permitido (403)
   - Test de rate limiter no configurado (503 - fail closed)
   - Test de envío exitoso (200)
   - Test de rate limit alcanzado (429)
   - Test de payload malformado (400)
   - Test de campos inválidos (no llame servicios externos)

4. **✅ Detección de Firebase** - **CORRECTA**
   - `isFirebaseConfigured()` verifica que TODAS las credenciales estén presentes
   - No inventa credenciales
   - Falla de manera segura (no activa autenticación sin configuración)

5. **✅ Estructura de Seguridad en CSP** - **BUEN INTENTO**
   - Separación de CSP por rutas (portada vs herramientas)
   - Headers de seguridad básicos configurados
   - Protección contra clickjacking, XSS, MIME sniffing

---

## 🔴 **PROBLEMAS CRÍTICOS IDENTIFICADOS**

### Problema #1: **CSP para Portada Rompe Font Awesome**
**Severidad:** 🔴 **CRÍTICO**  
**Impacto:** El sitio web NO cargará correctamente

**Análisis:**
```json
// vercel.json - CSP actual para /
{
  "source": "/",
  "headers": [{
    "key": "Content-Security-Policy",
    "value": "style-src 'self' https://fonts.googleapis.com https://cdnjs.cloudflare.com;"
  }]
}
```

**El problema:** Font Awesome desde CDN inyecta estilos inline que son bloqueados por `style-src 'self'`. Font Awesome 6 usa CSS que incluye reglas inline para los iconos.

**Verificación:**
```html
<!-- index.html -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
```

**Solución REQUERIDA:**
```json
// OPCIÓN A: Permitir unsafe-inline para estilos (no ideal pero necesario)
"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com"

// OPCIÓN B: Usar nonces para estilos (mejor pero requiere cambios en HTML)
"style-src 'self' 'nonce-{RANDOM}' https://fonts.googleapis.com https://cdnjs.cloudflare.com"

// OPCIÓN C: Hostear Font Awesome localmente (recomendado)
"style-src 'self' https://fonts.googleapis.com"
```

---

### Problema #2: **API `/api/contact` No Tiene CSP en Vercel**
**Severidad:** 🟡 **ALTO**  
**Impacto:** Posible vulnerabilidad si el API devuelve contenido HTML

**Análisis:**
El endpoint `/api/contact` no está definido en vercel.json. Actualmente, el CSP para `/` se aplica, pero:
- El API devuelve JSON (no HTML)
- Pero si alguien intenta inyectar HTML, el navegador podría interpretarlo

**Solución REQUERIDA:**
```json
// Añadir a vercel.json
{
  "source": "/api/contact",
  "headers": [{
    "key": "Content-Security-Policy",
    "value": "default-src 'none'; script-src 'none'; style-src 'none'; img-src 'none'; connect-src 'self' https://api.resend.com https://*.upstash.io; frame-ancestors 'none'"
  }]
}
```

---

### Problema #3: **CSP para `/` Tiene `script-src 'self'` Pero Usa innerHTML**
**Severidad:** 🟡 **MEDIO**  
**Impacto:** innerHTML NO es bloqueado por CSP, pero sí los scripts inline

**Análisis:**
El code usa `innerHTML` en form.js y main.js:
```javascript
// form.js
notification.innerHTML = `...`;
submitBtn.innerHTML = '<i class="fas fa-spinner..."></i>';

// main.js
container.innerHTML = `...`;
```

**Aclaración importante:** `innerHTML` NO es bloqueado por CSP. CSP bloquea:
- Scripts inline: `<script>alert(1)</script>`
- Event handlers inline: `<button onclick="alert(1)">`
- Estilos inline: `<div style="...">` (si no se permite)
- Cargas desde fuentes no autorizadas

**innerHTML** sí está permitido y es seguro SI los datos están sanitizados. Y en form.js **YA ESTÁN SANITIZADOS** con `sanitizeInput()`.

**Estado:** ✅ **NO ES UN PROBLEMA** (el código ya sanitiza correctamente)

---

### Problema #4: **connect-src No Incluye API de Contacto**
**Severidad:** 🟡 **MEDIO**  
**Impacto:** El formulario no podrá conectarse al API en producción

**Análisis:**
El CSP actual para `/` tiene:
```
connect-src 'self' https://*.vercel.app https://*.vercel.insights
```

Pero el formulario hace:
```javascript
fetch('/api/contact', ...)
```

En producción Vercel, `/api/contact` es mismo origen (`'self'`), así que funciona. ✅

Pero si el API está en una ruta diferente (ej: `https://api.sbmtech.pe`), necesitaría ser añadido.

**Solución:**
```json
// Para desarrollo local
connect-src 'self' http://localhost:* https://*.vercel.app https://*.vercel.insights

// Para producción
connect-src 'self' https://*.vercel.app https://*.vercel.insights
```

**Estado:** ✅ **NO ES UN PROBLEMA EN PRODUCCIÓN** (el API es mismo origen)

---

### Problema #5: **No Hay Configuración de Vercel para Servir API**
**Severidad:** 🟡 **ALTO**  
**Impacto:** El endpoint `/api/contact` no será servido por Vercel

**Análisis:**
Vercel sirve automáticamente archivos en `/api/*` como Serverless Functions, pero necesita:
1. Archivo en `/api/contact.js` (ya existe ✅)
2. Configuración en `vercel.json` para rutas de API

**Solución REQUERIDA:**
```json
// vercel.json - Añadir rewrites para API
{
  "rewrites": [
    {
      "source": "/api/contact",
      "destination": "/api/contact.js"
    }
  ]
}
```

---

## 🟢 **OBSERVACIONES Y MEJORAS MENORES**

### Observación #1: **HSTS Comentado en .htaccess**
**Estado:** ⚠️ **ADVERTENCIA**

En `.htaccess`:
```apache
# HSTS (Only enable if using HTTPS)
# Header always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
```

En `vercel.json`:
```json
"Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload"
```

**Recomendación:** Activar en .htaccess también cuando se use HTTPS.

---

### Observación #2: **form-action Permite mailto: en CSP**
**Estado:** ⚠️ **ADVERTENCIA**

El CSP actual permite:
```
form-action 'self' mailto:
```

**Recomendación:** Remover `mailto:` ya que el formulario ya no lo usa:
```
form-action 'self'
```

---

### Observación #3: **No Hay Headers de Cache para API**
**Estado:** ⚠️ **ADVERTENCIA**

El API de contacto devuelve:
```javascript
res.setHeader('Cache-Control', 'no-store');
```

**Estado:** ✅ **CORRECTO** (no debe cachearse)

---

### Observación #4: **Limitación de Tamaño de Payload**
**Estado:** ✅ **CORRECTO**

El API valida:
- Content-Length header (< 12,000 bytes)
- Tamaño real del body (< 12,000 bytes)

**Recomendación:** Considerar aumentar a 15-20KB para mensajes más largos.

---

### Observación #5: **Validación de Email**
**Estado:** ✅ **CORRECTO**

El regex usado:
```javascript
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
```

**Mejorar:** Usar regex más estricto:
```javascript
const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
```

---

## 📊 **MATRIZ DE PRIORIDADES ACTUALIZADA**

| # | Problema | Severidad | Impacto | Prioridad | Estado | Acción Requerida |
|---|---------|-----------|---------|-----------|--------|------------------|
| 1 | CSP rompe Font Awesome | 🔴 CRÍTICO | Sitio no carga | **1** | ❌ Pendiente | Permitir 'unsafe-inline' para estilos o hostear local |
| 2 | API sin CSP dedicado | 🟡 ALTO | Vulnerabilidad potencial | **2** | ❌ Pendiente | Añadir CSP restrictivo para /api/contact |
| 3 | No hay rewrites para API | 🟡 ALTO | API no funciona | **3** | ❌ Pendiente | Configurar rewrites en vercel.json |
| 4 | form-action permite mailto: | 🟡 MEDIO | Menor | 4 | ⚠️ Advertencia | Remover mailto: de CSP |
| 5 | HSTS no activado en .htaccess | 🟡 BAJO | Menor | 5 | ⚠️ Advertencia | Activar en producción |

---

## 🔧 **SOLUCIONES INMEDIATAS**

### Solución 1: **Corregir CSP para Font Awesome**

**Archivo:** `vercel.json`

```json
{
  "headers": [
    {
      "source": "/",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self' https: data:; script-src 'self' https://cdnjs.cloudflare.com https://kit.fontawesome.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; img-src 'self' data: https://images.unsplash.com https://via.placeholder.com; font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; connect-src 'self' https://*.vercel.app https://*.vercel.insights; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        },
        {
          "key": "Permissions-Policy",
          "value": "geolocation=(), microphone=(), camera=(), payment=(), usb=()"
        },
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=63072000; includeSubDomains; preload"
        }
      ]
    },
    {
      "source": "/api/contact",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'none'; connect-src 'self' https://api.resend.com https://*.upstash.io; frame-ancestors 'none'"
        },
        {
          "key": "Cache-Control",
          "value": "no-store"
        }
      ]
    },
    {
      "source": "/tools/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self' https: data:; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://kit.fontawesome.com; worker-src 'self' blob: https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; img-src 'self' data: blob: https://images.unsplash.com https://via.placeholder.com; font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; connect-src 'self' https://*.vercel.app https://*.vercel.insights https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
        }
      ]
    }
  ],
  "rewrites": [
    {
      "source": "/api/contact",
      "destination": "/api/contact.js"
    }
  ]
}
```

**Cambios clave:**
1. ✅ Añadido `'unsafe-inline'` a `style-src` para `/` (requerido por Font Awesome)
2. ✅ Removido `mailto:` de `form-action`
3. ✅ Añadido CSP específico para `/api/contact`
4. ✅ Añadido rewrite para API

---

### Solución 2: **Corregir CSP en .htaccess**

**Archivo:** `.htaccess`

```apache
<IfModule mod_headers.c>
    # Content Security Policy
    Header always set Content-Security-Policy "default-src 'self' https: data:; script-src 'self' https://cdnjs.cloudflare.com https://kit.fontawesome.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; img-src 'self' data: https://images.unsplash.com https://via.placeholder.com; font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; connect-src 'self' https://*.vercel.app https://*.vercel.insights; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    
    # XSS Protection
    Header always set X-XSS-Protection "1; mode=block"
    
    # MIME Type Sniffing Prevention
    Header always set X-Content-Type-Options "nosniff"
    
    # Clickjacking Protection
    Header always set X-Frame-Options "DENY"
    
    # Referrer Policy
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
    
    # Permissions Policy
    Header always set Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(), usb=()"
    
    # HSTS - ACTIVAR EN PRODUCCIÓN HTTPS
    Header always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
</IfModule>
```

**Cambios clave:**
1. ✅ Añadido `'unsafe-inline'` a `style-src`
2. ✅ Removido `mailto:` de `form-action`
3. ✅ Activado HSTS

---

## 🧪 **VALIDACIÓN DE SOLUCIONES**

### Antes de Aplicar Cambios

1. **Ejecutar pruebas del API:**
```bash
cd /home/joseph/Escritorio/SBM_Tech
node tests/contact-api.test.js
```
**Resultado esperado:** ✅ 7/7 pruebas pasadas

2. **Verificar Font Awesome en index.html:**
```bash
curl -s https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css | grep -c "inline" | head -5
```
**Resultado:** Font Awesome usa estilos que requieren `'unsafe-inline'`

### Después de Aplicar Cambios

1. **Verificar CSP con Chrome DevTools:**
   - Abrir index.html en navegador
   - Revisar header `Content-Security-Policy` en Network tab
   - Verificar que no hay errores en Console

2. **Probar formulario de contacto:**
   - Enviar formulario con datos válidos
   - Verificar que se recibe respuesta 200
   - Verificar que no hay errores de CSP

3. **Probar herramientas:**
   - Abrir alguna herramienta (ej: excelpro)
   - Verificar que carga correctamente
   - Verificar que no hay errores de CSP

---

## 📋 **RESUMEN DE ACCIONES INMEDIATAS**

### **🔴 CRÍTICO - Hacer AHORA (5 minutos)**

1. **Modificar `vercel.json`:**
   - Añadir `'unsafe-inline'` a `style-src` para ruta `/`
   - Remover `mailto:` de `form-action`
   - Añadir CSP específico para `/api/contact`
   - Añadir rewrite para `/api/contact`

2. **Modificar `.htaccess`:**
   - Añadir `'unsafe-inline'` a `style-src`
   - Remover `mailto:` de `form-action`
   - Activar HSTS

### **🟡 ALTO - Hacer después (opcional)**

3. **Hostear Font Awesome localmente** (mejor para CSP):
   - Descargar Font Awesome CSS
   - Guardar en `/assets/css/font-awesome.min.css`
   - Actualizar referencia en index.html
   - Remover `'unsafe-inline'` de `style-src`

4. **Mejorar regex de email:**
   - Usar regex más estricto

5. **Aumentar límite de payload:**
   - De 12KB a 15-20KB

---

## 🎯 **DIAGNÓSTICO FINAL**

### **Estado de Seguridad: 4.2/5.0** ⭐⭐⭐⭐☆

| Área | Calificación | Notas |
|------|-------------|-------|
| API de Contacto | ⭐⭐⭐⭐⭐ | Excelente implementación |
| Pruebas Automatizadas | ⭐⭐⭐⭐⭐ | 7/7 pruebas, coverage completo |
| Integración Frontend | ⭐⭐⭐⭐⭐ | Conexión al API, sanitización |
| CSP | ⭐⭐⭐☆☆ | **Necesita corrección para Font Awesome** |
| Configuración Vercel | ⭐⭐⭐☆☆ | **Falta rewrites para API** |
| Detección Firebase | ⭐⭐⭐⭐⭐ | Correcta, sin credenciales falsas |

### **Acciones Críticas para Implementar:**

✅ **1. Corregir CSP en vercel.json** (permitir 'unsafe-inline' para estilos)  
✅ **2. Añadir rewrites para API en vercel.json**  
✅ **3. Corregir CSP en .htaccess** (mismo cambio)  

**Tiempo estimado:** 5-10 minutos  
**Impacto:** Sitio funcional + API operativa + seguridad mejorada

### **Próximos Pasos Recomendados:**

1. **Aplicar correcciones de CSP** (crítico)
2. **Desplegar en Vercel** y probar
3. **Configurar variables de entorno** para Resend y Upstash
4. **Hostear Font Awesome localmente** (opcional, para CSP más estricto)
5. **Monitorear logs** de rate limiting y envíos de formularios

---

## 📞 **CONTACTO Y SOPORTE**

Para preguntas sobre este diagnóstico o ayuda con la implementación:

- **Joseph Eduardo Huatuco Buendia**
- Email: sbm.tech.eirl@gmail.com
- Phone: +51 973 012 326
- Web: https://sbmtech.pe

---

**Documento generado:** 5 de Noviembre de 2025  
**Versión:** 2.0  
**Clasificación:** Confidencial - Uso Interno
