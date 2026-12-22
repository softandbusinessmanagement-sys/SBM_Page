# Diagnóstico integral de la web y plataforma SBM TECH

**Fecha:** 20 de diciembre de 2026  
**Alcance:** repositorio local (`/home/joseph/Escritorio/SBM_Tech`), rama `main`, y sitio en producción `https://www.sbmtech.pe`  
**Tipo de análisis:** auditoría técnica, funcional, de producto, de contenidos, legal/SEO y de infraestructura.  
**Naturaleza de los porcentajes:** son estimaciones ponderadas por evidencia verificable, no una métrica exacta. La rúbrica se explica en la sección 2.

> **Actualización 22-dic-2026.** Este diagnóstico es del 20-dic y algunas cifras ya cambiaron:
> hoy hay **95 pruebas** (antes 38), **CI en GitHub Actions** (tests, enlaces, calidad y gitleaks),
> páginas legales y Libro de Reclamaciones publicados, y migraciones de Supabase con RLS verificadas por prueba.
> Endurecimiento aplicado: CSP **sin `unsafe-inline` en `script-src`** (scripts y manejadores en línea de
> CALCULAPRO, EXCELPRO y DocuPro movidos a archivos con delegación de eventos), supabase-js servido localmente,
> IP del cliente tomada de `x-vercel-forwarded-for`/`x-real-ip` para el rate limit, y escapado de datos en DocuPro y notificaciones.
> Pendiente: rotar claves de Supabase/Resend, retención de reclamos (5 años, coherente con `privacidad.html`)
> y pruebas E2E.

---

## 1. Veredicto ejecutivo

SBM TECH tiene una **base pública sólida**: una landing corporativa visible y funcional, **20 herramientas web implementadas**, **5 demos** (con distintos niveles de madurez), un portafolio de 5 proyectos, una API de contacto con buenas medidas de seguridad y **38 pruebas automatizadas que pasan**. La seguridad HTTP de la portada y las herramientas está bien resuelta.

Sin embargo, lo que falta no es “más landing”: falta la **capa de plataforma** que convierte el sitio en un negocio escalable:

- No existen **cursos ni clases**.
- No existen **cuentas de usuario reales**.
- No existen **pagos, suscripciones ni licencias activas**.
- No hay **base de datos, CMS ni backend de producto** (solo la API de contacto).
- No hay **diferenciación funcional entre gratis y pago**.
- Faltan **páginas legales** y el **Libro de Reclamaciones real**.
- Hay **deuda técnica y de seguridad** que bloquea el crecimiento (submódulos rotos, endpoint expuesto, limpieza pendiente, sin CI).

### Porcentajes clave

| Lectura | Avance estimado |
|---|---:|
| **Sitio público actual** (lo que ya ve un visitante: landing, 20 herramientas, demos, proyectos, contacto) | **~70%** |
| **Visión completa** (plataforma con productos, cursos, cuentas, gratis/pago, demos y proyectos) | **~43%** |
| **Capa nueva de monetización + productos + cuentas + cursos** | **~10%** |

**Conclusión corta:** el escaparate y las herramientas gratuitas están en buena forma; la **infraestructura de producto, monetización y educación está prácticamente por construir**. El mayor retorno no está en reescribir las 20 herramientas, sino en construir encima de ellas una plataforma comercial y de aprendizaje con base técnica correcta.

---

## 2. Rúbrica y cálculo del porcentaje

La ponderación refleja las prioridades indicadas: infraestructura, productos, cursos, herramientas gratis y de pago, demos y proyectos.

| # | Área | Peso | Avance | Ponderado | Motivo resumido |
|---|---|---:|---:|---:|---|
| 1 | Infraestructura técnica, despliegue y mantenibilidad | 18% | 55% | 9,9 | Sitio estático en Vercel con headers y API, pero sin build, CI, monorepo ni higiene; submódulos rotos y endpoint expuesto. |
| 2 | Sitio corporativo, marca y conversión | 10% | 80% | 8,0 | Landing completa, responsive, navegación, WhatsApp y formulario; faltan legales, SEO técnico, analítica y accesibilidad. |
| 3 | Herramientas gratuitas (20) | 17% | 85% | 14,45 | 20 implementaciones funcionales y documentadas; faltan pruebas E2E, SEO por herramienta y analítica de uso. |
| 4 | Herramientas de pago / monetización | 13% | 15% | 1,95 | Solo hay configuración de planes y restos de UI; todo está desactivado y no hay cobro ni validación. |
| 5 | Productos y catálogo comercial | 10% | 20% | 2,0 | Catálogo estático de herramientas; sin páginas de producto, precios activos, checkout ni licencias. |
| 6 | Cursos, clases y academia | 15% | 0% | 0,0 | No existe ninguna implementación. |
| 7 | Cuentas, datos y backend | 7% | 10% | 0,7 | Solo `/api/contact`. Stubs de Firebase sin compilar ni conectar. Sin base de datos ni CMS. |
| 8 | Demos interactivas | 7% | 65% | 4,55 | 2 interactivas reales (gimnasio, veterinaria) y 3 presentaciones; OnTable da 404 en producción y otras dependen de configuración. |
| 9 | Proyectos / portafolio | 3% | 55% | 1,65 | 5 proyectos en tarjetas; 3 sin caso de estudio ni detalle. |
| | **Total** | **100%** | | **43,2%** | |

**Sitio público actual:** áreas 1, 2, 3, 8 y 9 → 38,55 / 55 = **70,1%**.  
**Capa nueva (monetización + productos + cuentas + cursos):** áreas 4, 5, 6 y 7 → 4,65 / 45 = **10,3%**.

---

## 3. Inventario: lo que SÍ existe

### 3.1 Sitio corporativo (`index.html`)

- Landing de una sola página (1.179 líneas, 76 KB) con secciones: Inicio, Demos, Servicios, Líneas de trabajo, Proyectos, Catálogo de herramientas, Sobre nosotros, Contacto y footer.
- Navegación con menú “Ver más”, menú móvil, scroll suave, botón “volver arriba”, botón flotante de WhatsApp.
- Animación de carga con canvas de partículas y opción “Omitir animación”; respeta `prefers-reduced-motion`.
- 4 tarjetas de servicios: Sistemas SaaS, Software a Medida, Web y comercio electrónico, Automatización con IA.
- 3 líneas de trabajo: SBM Solutions, SBM Tools, SBM Enterprise.
- 5 proyectos: GMSchool, Sistema de Ventas – Taller Buendía, Sistema de Inventario en C++, docx2pdf, Incubadora Automatizada con Arduino.
- Catálogo con 20 tarjetas de herramientas, filtros por categoría y buscador visual (catálogo colapsable).
- Formulario de contacto conectado a `/api/contact` (Resend) y preparación de mensaje de WhatsApp.
- Identidad visual consistente (azul marino, cian, violeta), responsive, modo oscuro base.
- Metadatos básicos: description, keywords, author, Open Graph, favicon SVG. `lang="es"` y viewport correctos.

### 3.2 Las 20 herramientas

Todas están enlazadas desde la portada. Hay dos grupos: **10 con suite compartida** (`tools/shared/tool-suite.js` + `tool-suite.css`) y **10 independientes**.

| Herramienta | Implementación | Funcionalidad verificada en código | Estado |
|---|---|---|---|
| **EXCELPRO** | Independiente | 12 utilidades: unir/dividir Excel y CSV, Excel↔CSV, deduplicar, limpiar, comparar, estadísticas, validar RUC/DNI. SheetJS local. Límite técnico 100 MB. | Funcional; plan/limitaciones **desactivados** (`canPerform(){ return true; }`) |
| **DOCUPRO** | Independiente | 8 tipos de documento: cotización, proforma, orden de servicio, boleta de venta, contrato de servicio, contrato de compraventa, guía de remisión, acta de entrega. jsPDF por CDN. | Funcional; plan **desactivado** |
| **PDFMASTER** | Independiente | 13 utilidades PDF: unir, dividir, extraer, organizar, rotar, imágenes→PDF, PDF→PNG, extraer texto, PDF→DOCX, marca de agua, numeración, firma visible, optimizar. | Funcional; 6 tests unitarios; CDN |
| **COTIZAPRO** | Independiente | Cotizaciones con catálogo, clientes, descuentos, impuestos configurables, historial local, salida imprimible/PDF. | Funcional; 7 tests unitarios |
| **CALCULAPRO** | Independiente | 8 calculadoras: IGV, detracción, rentabilidad, amortización (hasta 600 cuotas + CSV), comisiones, RH/CTS, financiera, estadística. | Funcional; 7 tests unitarios; plan **desactivado** |
| **CONSTRUCALC** | Independiente | Estimación de materiales, cobertura y presupuesto de construcción. | Funcional; plan **desactivado** |
| **PROMPTIA** | Independiente | Constructor de prompts por tipo (artículo, post, email, guion, código, plan) y estilo. No llama IA. | Funcional; plan **desactivado** |
| **MARKETINGAI** | Independiente | Borradores de publicaciones por plantillas. No publica ni llama IA. | Funcional; plan **desactivado** |
| **QRBUSINESS** | Independiente | 8 modos QR estáticos: genérico, logo, color, estático, por lotes (máx. 20), menú, WiFi, vCard. | Funcional; plan **desactivado**; librería QR local |
| **MENUPRO** | Independiente | Carta digital: identidad, categorías, productos, precios, búsqueda, borrador local y descarga HTML autónoma. | Funcional |
| **CVPRO** | Suite compartida | Currículum con perfil, experiencia, educación, habilidades; impresión/PDF y descarga HTML. | Funcional |
| **CODERAI** | Suite compartida | JSON, URL, Base64, regex, SQL básico y explicación local. No ejecuta código. | Funcional |
| **ESTUDIAI** | Suite compartida | Tarjetas de estudio, práctica aleatoria y repaso. Sin persistencia. | Funcional |
| **NEGOCIAI** | Suite compartida | Estructura de idea de negocio, checklist y punto de equilibrio. | Funcional |
| **STOCKCALC** | Suite compartida | Punto de reposición, cobertura, rotación y valor de stock. | Funcional |
| **PRECIOPRO** | Suite compartida | Costos, margen, precio e IGV. | Funcional |
| **LEGALDOC** | Suite compartida | 7 borradores administrativos/comerciales imprimibles. | Funcional |
| **LINKPRO** | Suite compartida | Enlaces de contacto + QR estático de WhatsApp. | Funcional |
| **BIOPRO** | Suite compartida | Tarjeta profesional HTML descargable. | Funcional |
| **WEBTOOLS PRO** | Suite compartida | JSON, URL, Base64, palabras, UUID, contraseñas, color, HTML. | Funcional |

**Datos clave del catálogo:**
- 18 de 20 páginas cargan `assets/css/tools.css`.
- 17 de 20 herramientas **no tienen meta description**; ninguna tiene `canonical`.
- 7 herramientas conservan UI de plan/contadores (`currentPlan`, `dailyLimit`, modal vacío) pero el control está anulado con `canPerform(){ return true; }`: EXCELPRO, DOCUPRO, PROMPTIA, CALCULAPRO, CONSTRUCALC, MARKETINGAI y QRBUSINESS.
- 9 tarjetas del catálogo tienen un `<div class="tool-pricing">` vacío y oculto por CSS.
- 3 herramientas tienen pruebas unitarias de su lógica núcleo: PDFMASTER, COTIZAPRO, CALCULAPRO.
- No hay pruebas de navegador/E2E de los flujos completos.

### 3.3 Demos

| Demo | Tipo real | Estado |
|---|---|---|
| **DMA GYM** (`gimnasio-gestion/dma-demos/`) | 4 propuestas de landing (Movimiento, Propuesta web, Legado, Potencia) + panel de gestión local + prototipo de app para socios. | Sólida. Panel con datos ficticios en memoria/localStorage; README detallado; 7 tests de dominio. |
| **Inventario y ventas** (`inventario-main`) | App conectada a un **Google Apps Script real** (endpoint y spreadsheet hardcodeados). | Funciona contra el endpoint expuesto, pero es un riesgo de seguridad; `estilo-mejorado.css` falta (404) y la página está en inglés (`lang="en"`). |
| **Farmacia / botica** (`farmacia-inventario`) | App que exige configurar URL y clave de Google Apps Script; no tiene modo demo local. | La “demo” no es interactiva sin configuración previa. 4 tests de backend pasan. |
| **Veterinaria y petshop** (`veterinaria-inventario`) | Demo local con datos ficticios, localStorage, restablecer demo, boletas internas, reportes CSV. | Funcional e interactiva. |
| **OnTable** (`ontable/`) | App vanilla + dashboard React/Vite. | **Rota en producción: 404** porque la carpeta es un gitlink sin `.gitmodules` y no se despliega. |

`Sistemas Excel/demo-experience.html` no es una demo en sí: es una presentación animada de ~1,75 s (3 escenas) que luego enlaza a la app correspondiente. Las demos de inventario, farmacia y OnTable dependen de ese enlace.

### 3.4 Portafolio

5 proyectos mostrados con imagen, descripción y enlace. GMSchool y docx2pdf tienen enlace externo; Taller Buendía, Inventario en C++ e Incubadora Arduino solo llevan a “Solicitar información” (`#contact`). No hay páginas de caso de estudio, resultados, testimonios ni clientes.

### 3.5 Infraestructura, backend y seguridad

- **Hosting:** Vercel, producción activa en `https://www.sbmtech.pe` (redirección 308 desde `sbmtech.pe`).
- **Frontend:** HTML/CSS/JS estático, sin framework ni build. 43 archivos HTML, ~43.000 líneas de código (sin minificados), 11 hojas CSS, JS modular por página.
- **Backend:** una única función serverless `api/contact.js` (CommonJS, Node built-ins).
- **API de contacto:** validación estricta, límite de payload 12 KB, honeypot, CORS por lista de orígenes, rate limit 5/60 s con Upstash Redis (fail-closed), envío por Resend. Probada con 7 tests.
- **Headers de seguridad:** `vercel.json` define CSP para `/`, `/tools/(.*)` y `/api/contact`, más HSTS, X-Frame-Options, nosniff, Referrer-Policy y Permissions-Policy. `.htaccess` existe para Apache con reglas equivalentes.
- **Seguridad de código:** sin secretos privados en el repo (escaneo de `AIza...`, `sk_...`, `re_...`, claves privadas: sin hallazgos). `innerHTML` está acompañado de escape/sanitización en los flujos revisados.
- **Pruebas:** 38 tests pasan (7 contacto, 7 dominio gimnasio, 4 backend farmacia, 6 PDFMASTER, 7 COTIZAPRO, 7 CALCULAPRO).
- **Stubs de monetización:** `tools/shared/auth/` (Firebase Auth), `tools/shared/subscriptions/` (Firestore) y `tools/shared/config/index.ts` (planes, límites, Culqi). **No se compilan ni se importan en ninguna página**; no hay `package.json` raíz ni bundler.

### 3.6 Documentación

- `README.md` completo y honesto sobre alcance y límites.
- `tools/README.md` describe las 20 herramientas y sus límites.
- READMEs específicos de EXCELPRO, DOCUPRO, gimnasio, farmacia, veterinaria y OnTable.
- 5 documentos de diagnóstico/plan de noviembre de 2025 en la raíz (desactualizados respecto al estado actual).
- `docs/` y `shared/` existen pero están **vacíos** (solo carpetas).
- No hay `LICENSE`.

### 3.7 Producción verificada (20/12/2026)

| Recurso | Resultado |
|---|---|
| `https://www.sbmtech.pe/` | 200, Vercel, HSTS, CSP, XFO, nosniff |
| `/tools/excelpro/index.html` | 200, CSP de herramientas |
| `/Sistemas%20Excel/ontable/index.html` | **404** |
| `/Sistemas%20Excel/inventario-main/estilo-mejorado.css` | **404** |
| `/robots.txt` | **404** |
| `/sitemap.xml` | **404** |
| `/libro-reclamaciones.html` | 200, **sin CSP** |
| `/Sistemas%20Excel/demo-experience.html?demo=ontable` | 200, **sin CSP**; su botón de lanzamiento lleva al 404 de OnTable |
| `/api/contact` (GET) | 405 correcto (solo POST) |
| `/README.md` | 404 (no expuesto) |

---

## 4. Lo que NO existe o está incompleto

### 4.1 Bloqueantes críticos (P0)

1. **OnTable roto en producción.** `Sistemas Excel/ontable` y `Sistemas Excel/inventario-repo` están registrados como gitlinks (`modo 160000`) sin `.gitmodules`. En un clon o despliegue normal quedan vacíos. Verificado: `https://www.sbmtech.pe/Sistemas%20Excel/ontable/index.html` → 404. Además, `inventario-repo` apunta al remoto de un tercero (`edgarromerodev/inventario`) y no tiene licencia declarada.
2. **Endpoint de Apps Script expuesto.** `Sistemas Excel/inventario-main/script.js` y `Sistemas Excel/inventario-repo/script.js` contienen una URL `/exec` real de Google Apps Script y `sg.js` contiene un `SPREADSHEET_ID` real. Está publicado en el sitio. Hay que **rotar/revocar** la implementación, retirar el ID y mover la configuración a variables de entorno o configuración local del usuario.
3. **Libro de Reclamaciones no operativo.** `libro-reclamaciones.html` es una vista previa: no envía, no guarda, no genera constancia y lo advierte en pantalla. Para vender productos o cursos en Perú se necesita un canal real con registro, constancia y conservación (Ley 29571).
4. **Sin páginas legales.** No hay Política de Privacidad, Términos y Condiciones, Política de Cookies, Política de Reembolso/Cancelación ni aviso de tratamiento de datos (Ley 29733). Imposible vender cursos o suscripciones sin esto.
5. **Sin CI ni control de calidad automatizado.** No hay `.github/workflows`, `package.json` raíz, linter, formateador ni verificación de enlaces. Las pruebas se ejecutan a mano. No hay pruebas E2E.
6. **Sin build ni fuente única de verdad del catálogo.** El catálogo está duplicado en `index.html`, `README.md`, `tools/README.md`, las páginas de cada herramienta y `tools/shared/config/index.ts`. Añadir o cambiar un producto exige editar varios archivos a mano.
7. **Monetización apagada.** El único modelo de planes está en `tools/shared/config/index.ts` (Gratis S/0, Básico S/6.90, Premium S/11.90, Profesional S/19.90; límites de 5/15/50/100 MB y 5/50/∞ operaciones) pero:
   - no se compila (TypeScript sin build),
   - no se importa en ninguna página,
   - no hay backend que valide suscripciones,
   - 7 herramientas tienen el control anulado y 13 no tienen control alguno,
   - `featureFlags` tiene todo en `false` (`enableAnalytics`, `enablePWA`, `enableOfflineMode`, `enableSocialLogin`, `enablePeruvianPayments`).
   El cobro con Culqi solo existe como configuración vacía (`VITE_CULQI_PUBLIC_KEY`).

### 4.2 Infraestructura de producto ausente (P1)

- **Cuentas de usuario:** sin registro, login, recuperación de contraseña, perfil, verificación de email ni panel de cliente. Los stubs de Firebase Auth no están conectados.
- **Base de datos:** no hay tablas de usuarios, productos, planes, suscripciones, pagos, licencias, cursos, inscripciones, progreso, certificados, leads ni reclamaciones.
- **Pagos:** sin checkout, pasarela, webhooks, conciliación, facturación, boletas/facturas electrónicas, cupones, pruebas gratuitas, cambios de plan, cancelaciones ni reintentos.
- **Licencias/entitlements:** sin claves de licencia, sin validación de acceso en servidor, sin límites por plan confiables (un límite solo en cliente es trivialmente evitable).
- **CMS/contenido:** sin gestor para blog, casos de estudio, testimonios, FAQ, precios o páginas de producto. Todo el contenido está en HTML.
- **CRM/leads:** el formulario de contacto envía correo; no guarda leads, no etiqueta origen, no hay newsletter, secuencias de email ni seguimiento.
- **Panel de administración:** no existe.
- **Observabilidad:** sin analítica (GA4/Plausible/Umami), sin monitoreo de errores (Sentry), sin uptime, sin embudo de conversión.
- **Entornos:** sin staging/preview documentado ni variables de entorno documentadas en el repo (solo README).

### 4.3 Cursos y clases (P2)

No existe **nada** de academia:
- ni modelos de curso/módulo/lección,
- ni reproductor de video o alojamiento,
- ni inscripciones o acceso por compra,
- ni seguimiento de progreso,
- ni evaluaciones/certificados,
- ni contenido grabado o en vivo,
- ni página de instructor o programa,
- ni integración con pagos.

ESTUDIAI es una herramienta de tarjetas de estudio, no un LMS.

### 4.4 Crecimiento, SEO y accesibilidad

- **SEO técnico:** faltan `robots.txt`, `sitemap.xml`, `canonical`, JSON-LD (Organization/Product/Course/FAQ), Twitter Card, `og:image:alt`, y meta descriptions en 17/20 herramientas.
- **Contenido:** no hay blog, guías, casos de estudio, testimonios, FAQ ni páginas de comparación. El sitio depende de una sola página con anclas.
- **Rendimiento:** logo `LOGO.png` de 1,16 MB (1254×1254) usado en loader, header y footer; existe un SVG de marca sin usar en el header. 11 imágenes remotas de Unsplash sin `srcset` ni dimensiones explícitas; 5 hojas CSS + 5 JS + Font Awesome completo por CDN. Sin minificación ni cache-busting.
- **Accesibilidad:** no hay `<main>`, no hay enlace “Saltar al contenido”, los enlaces sociales del footer son solo iconos sin `aria-label`, y 15 de 23 enlaces `target="_blank"` no tienen `rel="noopener noreferrer"`.
- **Medición:** no hay ninguna herramienta de analítica ni eventos de conversión.
- **Legal/consentimiento:** sin política de cookies ni banner (no hace falta mientras no haya cookies no esenciales; sí hará falta al añadir analítica/ads).

### 4.5 Deuda técnica y limpieza del repositorio

| Hallazgo | Evidencia |
|---|---|
| Archivos basura en la raíz | `eguridad y herramientas de SBM TECH"` (salida de git diff) y `h -u origin NOMBRE_DE_LA_RAMA` (página de `man`) |
| Página vacía | `Sistemas Excel/index.html` pesa 0 bytes |
| Backups y pruebas viejas | `tools/excelpro/index.html.backup2` (92 KB), `test.html`, `prueba_rapida.html`, `servidor.py`, `iniciar.bat` |
| PDFs duplicados | `inventario-main/...pdf` y `inventario-repo/...pdf` (2,1 MB cada uno, mismo hash) |
| Directorio de build versionado | `Sistemas Excel/.vite/deps/` |
| Archivo ajeno | `Sistemas Excel/veterinaria-inventario/Untitled-1.js` (easter egg de Quokka) |
| Imagen duplicada | `assets/images/Foto de perfil.jpg` = `assets/images/hero/Perfil.jpeg` (86 KB) |
| `node_modules` local | 68 MB en `Sistemas Excel/ontable/dashboard/node_modules` (ignorado por git, pero infla el workspace) |
| Subrepos anidados | 2 gitlinks sin `.gitmodules` (`ontable`, `inventario-repo`) |
| CSS muerto | `holiday-showcase.css` (923 líneas), `intelligent-ux.css` (1.057), `christmas-campaign.css` (420): 2.400 líneas sin referencias |
| JS muerto | `initChristmasCarousel()` en `main.js` sin elemento en el DOM |
| Enlaces locales rotos | 3: `inventario-main/index.html` y `inventario-repo/index.html` → `estilo-mejorado.css`; `ontable/dashboard/index.html` → `/src/main.jsx` (solo dev) |
| Código duplicado | Lógica de estado/contadores/planes repetida inline en 7 herramientas |
| CSS/JS inline masivo | EXCELPRO (1.086 líneas HTML con JS inline), DOCUPRO (1.504 JS), CONSTRUCALC, MARKETINGAI, etc. |
| Ramas obsoletas | `nuevas_herramientas` y `feature/premium-particle-intro` están por detrás de `main` (no aportan commits nuevos) |
| Sin licencia | No hay archivo `LICENSE` en el repositorio |
| Documentación desactualizada | Los 5 diagnósticos de la raíz son de noviembre 2025 y no reflejan el estado actual |

### 4.6 Inconsistencias menores

- Títulos/nombres: `MARKETING AI` vs `MARKETINGAI`, `QR BUSINESS` vs `QRBUSINESS`.
- `inventario-main` está en inglés (`lang="en"`); el resto en español.
- `.htaccess` (Apache) y `vercel.json` (Vercel) conviven con reglas duplicadas; el `.htaccess` no aplica en Vercel y no todos los headers están alineados.
- Las páginas de demos y `libro-reclamaciones.html` no reciben CSP en producción (verificado).

---

## 5. Matriz de brechas frente a la visión

| Capacidad | Estado | Qué hay | Qué falta |
|---|---|---|---|
| Web corporativa | 🟡 80% | Landing completa, responsive, contacto, WhatsApp | Legales, SEO técnico, analítica, accesibilidad, contenido |
| Catálogo de herramientas | 🟡 75% | 20 herramientas en tarjetas y páginas propias | Fuente única de datos, páginas de producto, slugs limpios, buscador global |
| Herramientas gratis | 🟢 85% | 20 herramientas funcionales | E2E, analítica de uso, meta descriptions, unificar diseño |
| Herramientas de pago | 🔴 15% | Config de planes, restos de UI, campo Culqi vacío | Planes definidos, gating real, licencias, checkout, validación servidor |
| Cuentas de usuario | 🔴 5% | Stubs TS de Firebase | Auth real, perfil, panel, historial, dispositivos |
| Pagos / suscripciones | 🔴 0% | Nada activo | Culqi/Mercado Pago/Stripe, webhooks, facturación, cancelaciones |
| Cursos / clases | 🔴 0% | Nada | LMS, videos, lecciones, progreso, evaluaciones, certificados |
| Productos / catálogo comercial | 🔴 20% | Catálogo de herramientas | Modelo de producto, precios, bundles, páginas comerciales, checkout |
| Demos interactivas | 🟡 65% | Gimnasio y veterinaria funcionales; 3 presentaciones | OnTable desplegado, farmacia e inventario con modo demo local, unificar acceso |
| Portafolio / proyectos | 🟡 55% | 5 proyectos | Casos de estudio, resultados, testimonios, capturas, detalle |
| Backend / datos | 🔴 10% | API de contacto | DB, RLS, CMS, almacenamiento, APIs de producto |
| Legal | 🔴 15% | Aviso de demo en reclamaciones | Privacidad, términos, cookies, reembolsos, libro real, comprobantes |
| SEO y contenido | 🔴 30% | Meta básicos en portada | Robots, sitemap, canonical, JSON-LD, blog, FAQ, casos |
| Analítica y experimentación | 🔴 0% | Nada | Analítica, eventos, embudos, A/B, monitoreo |
| CI/CD y calidad | 🟡 35% | 38 tests unitarios | Workflow CI, E2E, lint, link checker, previews, staging |
| Seguridad | 🟡 65% | Headers, CSP, API robusta, sin secretos | Endpoint expuesto, CSP en demos, SRI en CDN, limpieza de datos |
| Mantenibilidad | 🔴 40% | Documentación decente | Build, componentes, eliminar duplicación, modularizar inline JS |

Leyenda: 🟢 sólido · 🟡 parcial · 🔴 ausente o crítico.

---

## 6. Plan de implementación recomendado

El orden importa: **primero infraestructura y confianza; después monetización; después cursos**. Vender cursos antes de tener cuentas, pagos y legales multiplica el retrabajo.

### Fase 0 — Higiene, seguridad y base confiable (1–2 semanas)

Objetivo: que todo lo publicado funcione y sea seguro de escalar.

1. **Resolver OnTable y los gitlinks**
   - Convertir `Sistemas Excel/ontable` e `inventario-repo` en carpetas normales del repo (o submódulos reales con `.gitmodules` y URL propia).
   - Decidir si `inventario-repo` (repo de tercero) se conserva; si sí, aislarlo con su licencia y sin endpoint propio.
   - Verificar que todos los targets de `demo-experience.js` respondan 200 en producción.
2. **Revocar el endpoint expuesto**
   - Revocar/regenerar la implementación de Apps Script y restringir acceso.
   - Quitar URL e ID del repo; usar configuración local del usuario o variables de entorno.
3. **Limpieza del repositorio**
   - Eliminar archivos basura, `index.html.backup2`, PDFs duplicados, `.vite`, `Untitled-1.js`, imagen duplicada, CSS/JS muerto y páginas de prueba.
   - Corregir los 3 enlaces rotos (`estilo-mejorado.css` o retirarlo; `dashboard/index.html` en dev).
   - Añadir reglas de `.gitignore` para `dist`/`.vite`/backups.
4. **Legal mínimo**
   - Política de Privacidad, Términos y Condiciones, Política de Cookies y Política de Reembolso.
   - Libro de Reclamaciones real: formulario con backend, almacenamiento, número de reclamo, constancia PDF/email y conservación.
   - Enlazarlos en el footer de todo el sitio.
5. **SEO técnico y accesibilidad básica**
   - `robots.txt`, `sitemap.xml`, `canonical`, JSON-LD `Organization` y `WebSite`.
   - Meta description en las 20 herramientas; `og:image` optimizada.
   - `<main>`, enlace “Saltar al contenido”, `aria-label` en enlaces de icono, `rel="noopener noreferrer"` uniforme.
6. **Base de ingeniería**
   - `package.json` raíz con scripts (`test`, `lint`, `check:links`, `check:html`).
   - GitHub Actions: tests + link checker + validación HTML + build.
   - README de variables de entorno y proceso de despliegue.
   - Analítica privacy-friendly (Plausible/Umami) con eventos de conversión.
7. **Rendimiento**
   - Sustituir `LOGO.png` por el SVG en header/footer/loader y optimizar `og:image`.
   - Convertir imágenes a WebP/AVIF, añadir `width`/`height` y `srcset`; alojar las imágenes propias en vez de Unsplash.
   - Font Awesome local o subset; minificar CSS/JS con el build.

**Criterio de salida Fase 0:** 0 enlaces rotos, 0 secretos/endpoints expuestos, 0 páginas sin CSP en producción, sitio 100% navegable y legalmente informado, CI en verde.

### Fase 1 — Arquitectura de producto y catálogo (2–4 semanas)

Objetivo: una sola fuente de verdad y una plataforma lista para cobrar.

1. **Elegir arquitectura base** (recomendación en sección 7).
2. **Modelo de datos central**:
   - `products` (herramienta, curso, bundle), `plans`, `prices`, `features`, `entitlements`.
   - `users`, `profiles`, `subscriptions`, `purchases`, `payments`, `licenses`.
   - `courses`, `modules`, `lessons`, `enrollments`, `progress`, `certificates`.
   - `leads`, `claims`, `coupons`, `events`.
3. **Catálogo único en JSON/DB** que alimente portada, páginas de producto, sitemap y comparativas. Dejar de duplicar el catálogo en HTML.
4. **Páginas de producto** con URL limpia (`/herramientas/excelpro`, `/cursos/...`), beneficios, límites, precio, FAQ, capturas y CTA.
5. **Definir gratis vs. pago** por herramienta:
   - Qué función es gratuita (gancho) y cuál es Pro.
   - Límites reales (archivos, operaciones, exportaciones, marca de agua, etc.).
   - Planes existentes como punto de partida: Gratis, Básico, Premium, Profesional (revisar precios y alcance con negocio).
6. **Página de precios** con comparativa y FAQ.
7. **CMS**: blog/casos/FAQ/testimonios en MDX o headless CMS.

**Criterio de salida Fase 1:** catálogo administrado desde un solo lugar, páginas de producto y precios publicadas, plan de entitlements aprobado.

### Fase 2 — Cuentas, pagos y acceso Pro (3–5 semanas)

Objetivo: cobrar de forma confiable y segura.

1. **Autenticación**: email/contraseña + Google, recuperación, verificación, sesión persistente, panel de usuario.
2. **Base de datos con RLS** (Supabase/Postgres): perfiles, suscripciones, compras, uso.
3. **Pasarela de pago**:
   - Perú: Culqi y/o Mercado Pago/Niubiz (evaluar comisiones y requisitos).
   - Internacional: Stripe (si se decide).
   - Checkout alojado o embebido, webhooks idempotentes, conciliación.
4. **Ciclo de suscripción**: alta, renovación, fallo de cobro, cambio de plan, cancelación, reembolso, historial.
5. **Entitlements en servidor**: la herramienta consulta al backend el plan/permisos antes de desbloquear funciones Pro. Nunca confiar solo en `localStorage`.
6. **Licencias** para herramientas locales: claves firmadas o token de sesión verificable; activación por dispositivo si se vende software instalable.
7. **Comprobantes**: boleta/factura electrónica vía OSE/PSE o proveedor; constancia de pago.
8. **Emails transaccionales** (Resend): bienvenida, compra, recibo, renovación, cancelación, recuperación de contraseña.
9. **Portal de cliente**: suscripción, pagos, descargas, cursos, datos.

**Criterio de salida Fase 2:** un usuario puede registrarse, pagar, desbloquear una herramienta Pro y gestionar su suscripción; un no pagador no puede saltarse el límite.

### Fase 3 — Academia y cursos (4–8 semanas)

Objetivo: lanzar la línea de educación.

1. **LMS propio ligero** o integración (según alcance):
   - Cursos, módulos, lecciones (video, texto, recursos).
   - Video en Cloudflare Stream/Mux/Vimeo o YouTube privado.
   - Progreso, marcado de completado, reanudar.
   - Evaluaciones y certificados descargables.
2. **Acceso por compra o suscripción**: matrícula ligada a pago/plan; acceso a contenido Pro.
3. **Página de curso**: programa, instructor, nivel, duración, precio, testimonios, FAQ.
4. **Panel de instructor/admin**: alta de cursos, lecciones, alumnos, progreso.
5. **Emails de curso**: bienvenida, recordatorio, finalización.
6. **Comunidad** (opcional): foro, comentarios, cohortes.

**Criterio de salida Fase 3:** curso publicado, comprable, con lecciones, progreso y certificado; acceso restringido correctamente.

### Fase 4 — Crecimiento y escala (continuo)

- SEO de contenido: blog, guías, casos de estudio, comparativas, programa de enlaces.
- Email marketing: newsletter, lead magnets, secuencias, recuperación de carrito.
- Product analytics y experimentación (A/B) con eventos de embudo.
- Programa de afiliados/referidos, cupones, bundles.
- PWA/offline para herramientas, i18n (ES/EN), API pública, equipos/empresas.
- QA continuo: E2E con Playwright, auditoría de accesibilidad y Lighthouse, monitoreo con Sentry.

---

## 7. Arquitectura y stack recomendado

### Recomendación principal

**Mantener las 20 herramientas existentes como apps estáticas** y construir alrededor una plataforma nueva. No reescribir las herramientas en la primera fase.

| Capa | Herramienta sugerida | Por qué |
|---|---|---|
| Web pública y contenido | **Astro** (o Next.js si se prefiere un solo framework) | Excelente rendimiento, islas interactivas, SEO, colecciones de contenido, despliegue estático en Vercel |
| Panel de usuario / curso | Componentes React/Vue con islas | Interactividad solo donde hace falta |
| Auth + DB + Storage | **Supabase** (Postgres + Auth + RLS + Storage) | Rápido de implementar, permisos por fila, ideal para suscripciones, cursos y progreso |
| Pagos Perú | **Culqi** o **Mercado Pago** (evaluar Niubiz/Izipay) | Medios locales, suscripciones y Yape/Plin según proveedor |
| Pagos internacional | Stripe (opcional) | Estándar global, si se abre ese mercado |
| Emails | **Resend** (ya integrado en contacto) | Transaccionales y secuencias |
| Video de cursos | Cloudflare Stream / Mux / Vimeo | Entrega segura y escalable |
| CMS/contenido | Astro Content Collections (MDX) o Sanity/Strapi | Blog, casos, FAQ sin tocar código |
| Analítica | Plausible / Umami + GA4 opcional | Privacidad y eventos de conversión |
| Monitoreo | Sentry + Vercel Analytics | Errores y rendimiento real |
| Pruebas | Vitest + Playwright | Unitarias + E2E de flujos críticos |
| CI/CD | GitHub Actions + Vercel Previews | Calidad antes de producción |

### Alternativa más simple (si se quiere validar rápido)

- **Astro + Supabase + Culqi** y un LMS mínimo propio (cursos/lecciones/progreso en Supabase).
- Sin Stripe, sin afiliados, sin i18n en la primera iteración.
- Mantener las herramientas actuales tal cual, con una capa de login/entitlement mínima.

### Lo que NO se recomienda

- Seguir añadiendo planes de pago **solo en JavaScript del cliente**: se evaden en minutos.
- Poner claves de Culqi/Firebase Admin/Resend en el frontend o en el repo.
- Construir cursos antes de tener auth + pagos + legales.
- Reescribir las 20 herramientas antes de validar el modelo comercial.
- Seguir duplicando el catálogo en HTML y READMEs.

---

## 8. Modelo de datos mínimo sugerido

```
users (id, email, name, role, created_at)
profiles (user_id, phone, company, avatar_url)
products (id, slug, type [tool|course|bundle], name, summary, status)
plans (id, slug, name, price_pen, interval, features_json)
product_entitlements (product_id, plan_id, feature_key, limit_value)
subscriptions (id, user_id, plan_id, status, current_period_end, provider, provider_ref)
payments (id, user_id, subscription_id, amount, currency, status, receipt_url, created_at)
courses (id, slug, title, description, level, cover_url, status)
modules (id, course_id, title, position)
lessons (id, module_id, title, type [video|text|quiz], content, duration, position, is_free)
enrollments (id, user_id, course_id, source, created_at)
progress (id, enrollment_id, lesson_id, completed_at)
certificates (id, user_id, course_id, code, issued_at)
leads (id, name, email, phone, source, message, status, created_at)
claims (id, code, user_id, type, detail, status, response, created_at)
```

Reglas clave:
- RLS activo en todas las tablas.
- Compras/entitlements se escriben solo desde webhooks/backend.
- El frontend consulta permisos al backend; nunca decide el acceso por sí solo.
- Los datos de contacto y reclamaciones no se guardan en `localStorage`.

---

## 9. KPIs para medir el avance real

| Etapa | Indicador | Meta inicial |
|---|---|---|
| Base | Enlaces rotos | 0 |
| Base | Páginas de producción sin CSP | 0 |
| Base | Cobertura de tests de flujos críticos | 100% de rutas de pago/auth/contacto |
| Base | Lighthouse Performance/SEO/A11y en portada | ≥ 90 |
| Producto | Productos con página propia y precio | 100% del catálogo |
| Monetización | Checkout funcional en producción | 1 pasarela activa |
| Monetización | Conversión visita → registro | medir y mejorar |
| Monetización | Conversión registro → pago | medir y mejorar |
| Cuentas | Usuarios registrados / activos | medir |
| Cursos | Cursos publicados / inscripciones / % finalización | medir |
| Soporte | Tiempo de respuesta a contacto y reclamos | < 24 h hábiles |
| Legal | Reclamos con constancia emitida | 100% |

---

## 10. Conclusión

La web de SBM TECH **ya no es un prototipo vacío**: tiene una landing profesional, 20 herramientas reales, demos valiosas, contacto funcional y una base de seguridad por encima del promedio. Eso explica que el **sitio público actual esté alrededor del 70%**.

Pero la visión que se quiere construir —productos, cursos, clases, herramientas de pago y gratis, cuentas y escala— **no existe todavía como plataforma**. El avance hacia esa visión es de **~43%**, y la capa de monetización/cuentas/productos/cursos apenas **~10%**.

El orden correcto es:

1. **Asegurar y limpiar la base** (OnTable, endpoint expuesto, legales, libro real, CI, SEO, rendimiento).
2. **Crear la infraestructura de producto** (catálogo único, páginas de producto, planes, Supabase, auth).
3. **Activar pagos y acceso Pro** (Culqi/Mercado Pago, webhooks, entitlements en servidor).
4. **Lanzar la academia** (cursos, lecciones, progreso, certificados).
5. **Crecer con contenido, analítica y automatización**.

Hacerlo en ese orden evita reconstruir dos veces y convierte las 20 herramientas que ya funcionan en el activo comercial de la plataforma.

---

### Anexo A — Evidencia de comandos ejecutados

- `git log --oneline -20`, `git branch -a`, `git remote -v`, `git ls-files -s | grep '^160000'`.
- Pruebas: `node --test` en los 6 archivos (38/38 en verde).
- Conteo de archivos: 43 HTML, 152 archivos versionados, 20 herramientas, 5 demos, 5 proyectos.
- Verificación de enlaces locales: 3 rotos.
- Escaneo de secretos/endpoints: sin claves privadas; sí endpoint Apps Script y spreadsheet ID reales en `inventario-main`/`inventario-repo`.
- Comprobaciones HTTP a producción: 200/404 documentados en la sección 3.7.
- Comparación de `index.html` local vs producción: idénticos (76.099 bytes).

### Anexo B — Convenciones y límites

- La revisión de las 20 herramientas fue estática (código/estructura) más pruebas unitarias existentes; no se ejecutó un recorrido E2E en navegador de cada flujo.
- Las estimaciones de porcentaje son de dirección y priorización; deben revisarse cuando se definan precios, alcance de cursos y modelo de negocio.
- Las recomendaciones legales son orientativas: validar con asesoría legal y contable en Perú antes de vender.


---

## Adenda (20 de diciembre de 2026) — Cierre de Fase 0 y decisiones de Fase 1/2

### Fase 0 ejecutada en el repositorio (pendiente de commit/despliegue)

- Limpieza: eliminado `Sistemas Excel/inventario-repo` (gitlink duplicado) y
  convertido `Sistemas Excel/ontable` a archivos versionados normales; retirados
  archivos sueltos, PDFs duplicados, CSS/JS sin uso, `.vite`, `node_modules` y
  `dashboard/dist`; documentación histórica movida a `docs/archive/2025/`.
- Seguridad: URL de Apps Script fuera de `inventario-main/script.js` (ahora se
  configura en el navegador vía `sbm:inventario:scriptUrl`), `sg.js` con
  placeholder de spreadsheet ID, CSP global en `vercel.json` y `.htaccess`,
  `.vercelignore` para excluir documentación/tests/fuentes internas.
- Legal: `privacidad.html`, `terminos.html`, `cookies.html`, `reembolsos.html`,
  enlaces legales en landing, herramientas y pie; Libro de Reclamaciones real
  vía `api/complaints.js` con Upstash Redis (retención 5 años, rate limit 5/h) y
  Resend (constancia al consumidor y aviso interno), modo fail-closed 503.
- SEO/rendimiento/accesibilidad: imágenes locales WebP, `og-image.png`,
  canonical www, JSON-LD Organization/WebSite, `robots.txt`, `sitemap.xml`,
  skip link, `<main>`, aria-labels y rel en enlaces externos.
- Ingeniería: `package.json` sin dependencias, 47 pruebas (`npm test`),
  validadores `scripts/check-links.mjs` y `scripts/check-quality.mjs`
  (`npm run check`), CI en `.github/workflows/ci.yml`.

### Decisiones de arquitectura registradas por el usuario

- **Fase 1:** construir la plataforma sobre **Supabase** (Auth, PostgreSQL,
  Storage, RLS, APIs JSON) aprovechando el despliegue actual en Vercel.
- **Fase 2:** usar **Mercado Pago** como pasarela, con contabilidad legal de
  ingresos y gastos, emisión de boletas/facturas para compras y suscripciones,
  y panel de administración. Antes de implementar deben resolverse los
  requisitos de configuración, tributarios y legales en Perú (proveedor de
  facturación electrónica, IGV, tratamiento contable de reembolsos y
  protección de datos).
- **Analítica:** diferida hasta contar con cuenta/proveedor (Plausible/Umami);
  no se instalaron rastreadores de terceros.
- **Pendientes manuales:** revocar/recrear el despliegue real de Google Apps
  Script y revisar permisos de la hoja; configurar variables de entorno en
  Vercel; validar textos legales con asesoría; hacer commit/push y desplegar.

---

## Adenda D (20 de diciembre de 2026) — Logo, seguridad y respuestas de producto

### Estado de despliegue

- `a8c03a4` (Fase 0) ya está en producción: `robots.txt`, `sitemap.xml`,
  páginas legales y APIs responden correctamente.
- `78b5bef` restaura el logo original de la empresa (imagen PNG cuadrada
  original en cabecera, loader, favicon, herramientas y página OG) y elimina el
  icono SVG temporal. Está pendiente de push al momento de esta adenda.
- La CSP y los encabezados de producción se verificaron; el endpoint antiguo de
  Apps Script ya no está en el código desplegado y `sg.js` responde `404`.

### Seguridad de Google Apps Script

- La URL antigua de Apps Script, presente en el historial de Git, respondió
  `302` con redirección a `script.googleusercontent.com` y `user_content_key`.
  No se pudo seguir la redirección por DNS del entorno, pero el `302` indica que
  la implementación antigua **sigue activa** y debe revocarse.
- Procedimiento completo en
  [docs/SEGURIDAD_APPS_SCRIPT.md](SEGURIDAD_APPS_SCRIPT.md).

### Respuestas del usuario sobre Fase 2 (legal/tributario)

- Datos de empresa confirmados: Software & Business Management Technologies
  E.I.R.L., RUC 20616631528, Carretera Central s/n, Hualhuas, Huancayo.
- Régimen: **MYPE**. Afecta a IGV; los precios al público deben incluir IGV.
- Aún no emite facturas/boletas electrónicas ni tiene proveedor, series ni
  correlativos. Prefiere que el sistema genere reportes contables para que su
  contador facture.
- Necesita un documento/reporte de ingresos y egresos.
- Reembolsos y cancelaciones alineados a Mercado Pago y a la política legal.
- Queda pendiente enviar el texto de la minuta, representante legal/DNI y CIIU.

### Respuestas del usuario sobre productos y SBM Academy

- Se venderá todo el catálogo de 8 líneas: SBM Moments, SBM Invitations, SBM
  Business Tools, SBM Web Solutions, SBM Business Management, SBM Access &
  Control, SBM Academy y SBM Enterprise Solutions; además de IT Services,
  Network Solutions y Business Consulting.
- Precios aún no definidos. La mayoría de herramientas será gratuita; las
  funciones Pro se definirán una por una.
- SBM Academy iniciaría con 6 cursos propuestos, niveles de certificación
  privada, programas de especialización y verificación pública de certificados.
  No se deben presentar como títulos oficiales.
- Catálogo completo en
  [docs/CATALOGO_COMERCIAL_2026.md](CATALOGO_COMERCIAL_2026.md).

### Respuestas del usuario sobre acceso y cuentas

- Administradores: varios, con permisos distintos; acceso con correo y
  contraseña y validación automática de sesión/permisos.
- Alumnos/clientes: solo con cuenta de Google; perfil editable con campos
  restringidos y protección contra abuso.
- Cuentas técnicas: Supabase, Google Cloud, Mercado Pago y Resend aún no
  existen. Vercel ya está conectado a GitHub. El dominio se compró en
  PuntoPe/Punto.pe (confirmar nombre exacto).

### Consecuencia

La Fase 1 no se inicia hasta publicar `78b5bef` y verificar producción. Además,
la operación real de contacto y Libro de Reclamaciones requiere configurar
Resend (con dominio verificado) y Upstash Redis en Vercel. El plan técnico
actualizado está en [docs/PLAN_FASES_1_3.md](PLAN_FASES_1_3.md).
