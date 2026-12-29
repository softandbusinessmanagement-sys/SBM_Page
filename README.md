<p align="center">
  <img src="assets/images/logos/sbmtech-logo.png" alt="Logo de SBM TECH" width="120" height="120">
</p>

<p align="center">
  <strong>SOFTWARE &amp; BUSINESS MANAGEMENT TECHNOLOGIES E.I.R.L.</strong>
</p>

<h1 align="center">SBM TECH</h1>

<p align="center">
  Software a medida, herramientas digitales y soluciones empresariales.<br>
  Huancayo, Junín, Perú
</p>

<p align="center">
  <a href="https://www.sbmtech.pe">Sitio web</a> ·
  <a href="#demos-interactivas">Demos</a> ·
  <a href="#catalogo-de-herramientas">Herramientas</a> ·
  <a href="#servicios-y-lineas-de-trabajo">Servicios</a> ·
  <a href="#contacto">Contacto</a>
</p>

---

SBM TECH desarrolla productos digitales y sistemas para resolver necesidades
concretas de negocios y organizaciones. El sitio reúne el portafolio, demos
interactivas y un catálogo de herramientas que se ejecutan principalmente en el
navegador.

## Contenido

- [Estado del proyecto](#estado-del-proyecto)
- [Demos interactivas](#demos-interactivas)
- [Catálogo de herramientas](#catalogo-de-herramientas)
- [Servicios y líneas de trabajo](#servicios-y-lineas-de-trabajo)
- [Proyectos destacados](#proyectos-destacados)
- [Legal, privacidad y Libro de Reclamaciones](#legal-privacidad-y-libro-de-reclamaciones)
- [Ejecutar el sitio localmente](#ejecutar-el-sitio-localmente)
- [Pruebas, validación y CI](#pruebas-validacion-y-ci)
- [Arquitectura y hoja de ruta](#arquitectura-y-hoja-de-ruta)
- [Catálogo comercial y académico](docs/CATALOGO_COMERCIAL_2026.md)
- [Plan de implementación Fases 1-3](docs/PLAN_FASES_1_3.md)
- [Alcance y estado de las integraciones](#alcance-y-estado-de-las-integraciones)
- [Configuración de entorno y despliegue](#configuracion-de-entorno-y-despliegue)
- [Contacto](#contacto)

## Estado del proyecto

La **Fase 0** (saneamiento de la base) está implementada en el repositorio:

- Limpieza de archivos duplicados, restos de servidores locales, CSS/JS sin uso
  y carpetas heredadas; `sistemas/ontable` pasó a ser código versionado
  normal y se retiró el repositorio duplicado `inventario-repo`.
- Retiro de secretos del código servido: la URL de Google Apps Script de
  `inventario-main` se configura ahora en el navegador y el ID de hoja en
  `sg.js` es un marcador de posición.
- Páginas legales, Libro de Reclamaciones conectado a una API real con
  constancia por correo y política de cookies/almacenamiento local.
- Optimización de imágenes a WebP, metadatos SEO/Open Graph/JSON-LD, `robots.txt`,
  `sitemap.xml`, enlace para saltar al contenido, etiquetas accesibles en
  enlaces sociales y cabeceras CSP globales.
- Pruebas automatizadas, validadores de enlaces/SEO y flujo de CI en GitHub
  Actions sin dependencias npm.

La Fase 0 está cerrada en código y publicada: commits `a8c03a4`, `78b5bef`
(logo original) y `474c27a` (documentación y catálogo), con `main` sincronizado
con `origin/main`. En producción se verificaron `/`, `/robots.txt`,
`/sitemap.xml`, `/privacidad.html`, `/libro-reclamaciones.html` y
`/tools/excelpro/` (HTTP 200), el logo PNG activo y las APIs con validación de
entrada. Para que contacto y Libro de Reclamaciones procesen envíos reales aún
faltan Resend (con dominio verificado) y Upstash Redis configurados en Vercel.

La **Fase 1** (plataforma de producto con Supabase) está en curso: el proyecto
Supabase ya existe y se prepararon las migraciones
`0001_profiles_roles.sql` (perfiles, roles, permisos, auditoría y RLS) y
`0002_catalog_academy.sql` (catálogo, precios, Academy, inscripciones, progreso
y certificados), además de la página `cuenta.html` con acceso Google y el
esquema de configuración pública. Antes de continuar hay que rotar las claves
expuestas, aplicar las migraciones, configurar Google OAuth y publicar la nueva
publishable key en `assets/js/supabase-config.js`. Ver el
[Plan de implementación Fases 1-3](docs/PLAN_FASES_1_3.md), la
[guía de Supabase](supabase/README.md), el
[Catálogo comercial y académico](docs/CATALOGO_COMERCIAL_2026.md) y el
[Perfil legal](docs/PERFIL_LEGAL_2026.md).

## Demos interactivas

Las demos presentan flujos de gestión con datos de ejemplo. No representan
conexiones a sistemas productivos ni guardan operaciones reales.

| Demo | Qué puedes explorar | Acceso |
|---|---|---|
| DMA GYM | Cuatro diseños web, planes comerciales, un panel de gestión y un prototipo móvil para socios con rutinas guiadas. | [Abrir propuestas DMA GYM](sistemas/gimnasio-gestion/dma-demos/index.html) |
| Demos por rubro | Landing y sistema de gestión interactivo para 23 rubros (restaurante, hotel, botica, colegio, ferretería, gimnasio, veterinaria y más), con datos ficticios. | [Explorar catálogo](demos/rubros/index.html) |
| Inventario y ventas | Productos, movimientos de inventario y operaciones de venta. | [Ver demo](demos/demo-experience.html?demo=inventory) |
| Inventario para botica | Medicamentos, reposiciones, existencias y ventas. | [Ver demo](demos/demo-experience.html?demo=pharmacy) |
| Gestión veterinaria | Historial clínico por paciente, atenciones, descuentos, farmacia y ventas de Petshop. | [Ver presentación](demos/demo-experience.html?demo=veterinary) · [Abrir demo del sistema](sistemas/veterinaria-inventario/demo.html) |
| OnTable | Registro de operaciones y consulta de reportes de IGV y libros PLE. | [Ver demo](demos/demo-experience.html?demo=ontable) |

El panel de DMA GYM funciona con información ficticia y conserva los cambios
solo durante la sesión. La [propuesta de app para socios](sistemas/gimnasio-gestion/dma-demos/app-socios.html)
es un prototipo de navegación; no crea cuentas, valida membresías ni guarda
rutinas reales. Consulta el [README de la demo de gestión](sistemas/gimnasio-gestion/README.md)
para conocer su alcance y configuración.

## Catálogo de herramientas

El repositorio incluye 21 herramientas web. La mayoría procesa la información
localmente en el navegador; sus funciones, límites y dependencias están
detallados en el [README del catálogo](tools/README.md).

| Herramienta | Uso principal | Abrir |
|---|---|---|
| EXCELPRO | Importar, limpiar, comparar y transformar archivos Excel y CSV. | [Abrir](tools/excelpro/index.html) |
| DOCUPRO | Preparar documentos PDF empresariales desde formularios. | [Abrir](tools/docupro/index.html) |
| PDFMASTER | Editar, organizar, convertir y exportar archivos PDF. | [Abrir](tools/pdfmaster/index.html) |
| COTIZAPRO | Crear cotizaciones con catálogo, descuentos, impuestos e historial local. | [Abrir](tools/cotizapro/index.html) |
| CALCULAPRO | Calculadoras comerciales y financieras; calendario de amortización exportable. | [Abrir](tools/calculapro/index.html) |
| CONSTRUCALC | Estimar materiales, cobertura y presupuesto de construcción. | [Abrir](tools/construcalc/index.html) |
| PROMPTIA | Crear y organizar prompts; no ejecuta modelos de IA. | [Abrir](tools/promptia/index.html) |
| MARKETINGAI | Preparar borradores de publicaciones mediante plantillas. | [Abrir](tools/marketingai/index.html) |
| QRBUSINESS | Generar códigos QR estáticos y hojas con varios códigos. | [Abrir](tools/qrbusiness/index.html) |
| CVPRO | Organizar un currículum y prepararlo para imprimir o guardar como PDF. | [Abrir](tools/cvpro/index.html) |
| CODERAI | Formatear JSON, probar expresiones regulares y transformar texto; no ejecuta código ni consulta IA. | [Abrir](tools/coderai/index.html) |
| ESTUDIAI | Crear tarjetas, practicar con preguntas aleatorias y repasar las que requieren más atención. | [Abrir](tools/estudiai/index.html) |
| NEGOCIAI | Estructurar ideas de negocio y estimar el punto de equilibrio. | [Abrir](tools/negociai/index.html) |
| STOCKCALC | Estimar reposición, cobertura, rotación y valor de existencias. | [Abrir](tools/stockcalc/index.html) |
| PRECIOPRO | Desglosar costos, precio sugerido, margen e IGV ingresado. | [Abrir](tools/preciopro/index.html) |
| LEGALDOC | Preparar borradores imprimibles de comunicaciones y documentos internos. | [Abrir](tools/legaldoc/index.html) |
| LINKPRO | Crear enlaces de contacto y códigos QR estáticos. | [Abrir](tools/linkpro/index.html) |
| MENUPRO | Diseñar una carta y descargarla como archivo HTML autónomo. | [Abrir](tools/menupro/index.html) |
| BIOPRO | Crear una tarjeta profesional descargable como HTML local. | [Abrir](tools/biopro/index.html) |
| DIAGRAMPRO | Diseñar diagramas entidad-relación y generar SQL para PostgreSQL, MySQL o SQLite, con validación y exportación SVG/JSON. | [Abrir](tools/diagrampro/index.html) |
| WEBTOOLS PRO | Utilidades para JSON, URL, Base64, texto, contraseñas y colores. | [Abrir](tools/webtools/index.html) |

## Servicios y líneas de trabajo

### SBM Solutions

Análisis y desarrollo de sitios, aplicaciones y sistemas alineados con los
procesos de cada organización. Incluye definición de requisitos, desarrollo,
validación, implementación y soporte según el alcance acordado.

### SBM Tools

Diseño de herramientas web propias para documentos, archivos, cálculos, estudio
y gestión. El catálogo se prioriza y valida progresivamente; no todas las
funciones anunciadas como posibles integraciones están activas.

### SBM Enterprise

Soluciones empresariales e integraciones para organizar procesos y facilitar la
operación, con alcance y prioridades definidos junto con cada empresa.

La web también presenta capacidades en sistemas SaaS, software personalizado,
sitios web y comercio electrónico, y evaluación de oportunidades de
automatización e integración con IA.

El catálogo completo de las 11 líneas comerciales, los servicios complementarios
y SBM Academy está en
[docs/CATALOGO_COMERCIAL_2026.md](docs/CATALOGO_COMERCIAL_2026.md). Los precios
siguen pendientes; los servicios personalizados se cotizan y las herramientas
actuales se mantienen gratuitas hasta definir sus funciones Pro.

## Proyectos destacados

| Proyecto | Descripción | Enlace |
|---|---|---|
| GMSchool · IEP Gabriela Mistral | Plataforma web institucional para la IEP Gabriela Mistral: servicios educativos, matrícula, comunidad, galería, repositorio y asistente de WhatsApp. | [Visitar sitio](https://gmschool.pe/) |
| FILAM Centroplast | Sitio corporativo y catálogo digital de tuberías y accesorios de PVC/HDPE: productos, descargas técnicas, contacto y área de cliente. | [Visitar sitio](https://www.filamcentroplast.com.pe/) |
| Sistema de Ventas – Taller Buendía | Aplicación de escritorio para ventas, clientes, contratos e inventario. | [Solicitar información](https://www.sbmtech.pe/#contact) |
| Sistema de Inventario en C++ | Gestión de inventario con listas enlazadas, operaciones CRUD, búsqueda y ordenamiento. | [Consultar](https://www.sbmtech.pe/#contact) |
| docx2pdf | Conversión de documentos y archivos a PDF en el navegador. | [Abrir aplicación](https://docx2pdf-jet.vercel.app/) |
| Incubadora automatizada con Arduino | Control de temperatura y humedad con Arduino y sensor DHT11. | [Solicitar información](https://www.sbmtech.pe/#contact) |

## Legal, privacidad y Libro de Reclamaciones

Páginas publicadas:

- [Política de Privacidad](privacidad.html)
- [Términos y Condiciones](terminos.html)
- [Política de Cookies](cookies.html)
- [Política de Reembolsos y Cancelaciones](reembolsos.html)
- [Libro de Reclamaciones virtual](libro-reclamaciones.html)

El **Libro de Reclamaciones** es un formulario real que envía la reclamación a
`POST /api/complaints` (`api/complaints.js`). La API:

- valida origen, campos, tamaño, consentimiento y honeypot;
- limita a 5 envíos por hora e IP mediante Upstash Redis;
- guarda cada reclamo con código `SBM-YYYYMMDD-XXXXXX` y retención de 5 años
  (clave `claims:<código>`);
- envía una constancia al consumidor y una notificación al equipo mediante
  Resend;
- falla de forma cerrada con HTTP 503 si faltan variables de entorno.

El canal queda operativo en producción solo cuando estén configuradas las
variables indicadas en [Configuración de entorno y despliegue](#configuracion-de-entorno-y-despliegue)
y el dominio de envío esté verificado en Resend. La vista de reclamaciones de
DMA GYM (`sistemas/gimnasio-gestion/dma-demos/reclamaciones.html`) sigue
siendo una demostración sin envío ni almacenamiento; no es un canal oficial.

Los textos legales son borradores técnicos basados en la información registrada
de la empresa (RUC 20616631528) y deben ser revisados por asesoría legal y
contable antes de su uso definitivo. No hay herramientas de analítica ni
rastreadores de terceros instalados: el sitio solo usa almacenamiento local del
navegador para preferencias y configuración de algunas herramientas.

## Ejecutar el sitio localmente

Para el sitio estático se necesita Python 3. Desde la raíz del repositorio:

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000>. Las páginas y rutas de las herramientas están
enlazadas desde `index.html`; algunas funciones dependen de bibliotecas CDN y
requieren conexión a internet.

Las funciones de `api/` (`/api/contact` y `/api/complaints`) se ejecutan en
Vercel. Para probarlas localmente con sus variables de entorno configuradas:

```bash
vercel dev
```

El servidor estático de Python no ejecuta esas rutas de API.

## Pruebas, validación y CI

Requiere Node.js 20 o superior. No hay dependencias npm que instalar: las
pruebas y validadores usan módulos nativos de Node.

```bash
npm test          # pruebas unitarias y de APIs (47 pruebas)
npm run check     # enlaces locales, anclas, SEO, accesibilidad estructural y configuración
npm run verify    # ejecuta pruebas + validaciones
```

Los validadores están en `scripts/check-links.mjs` y
`scripts/check-quality.mjs`. El flujo de integración continua está en
`.github/workflows/ci.yml` y se ejecuta en `push` a `main` y en pull requests.

## Arquitectura y hoja de ruta

### Fase 1 — Plataforma de producto (decisión: Supabase)

- **Base elegida:** Supabase (Auth, PostgreSQL, Storage y Row Level Security)
  con APIs JSON desplegadas en Vercel, aprovechando el despliegue actual.
- **Alcance previsto:** catálogo único de las 11 líneas comerciales, cuentas y
  perfiles, planes/entitlements, cursos y clases de SBM Academy, progreso de
  aprendizaje, certificados verificables y panel de administración inicial.
- **Reglas:** RLS activo en todas las tablas; compras y permisos se escriben
  solo desde backend/webhooks; el frontend nunca decide el acceso por sí solo;
  los datos sensibles de contacto o reclamaciones no se guardan en
  `localStorage`.
- **Estado:** en curso. Proyecto Supabase creado; migraciones `0001` (perfiles,
  roles, permisos, auditoría y configuración) y `0002` (catálogo, Academy,
  inscripciones, progreso y certificados) listas. La página `cuenta.html` y
  `assets/js/account.js` implementan acceso con Google, perfil editable y cierre
  de sesión. Falta rotar claves, ejecutar las migraciones, configurar Google
  OAuth, cargar la publishable key y completar contenido del aula y panel.
  Detalle técnico y modelo de datos en
  [docs/PLAN_FASES_1_3.md](docs/PLAN_FASES_1_3.md); pasos en
  [supabase/README.md](supabase/README.md).

### Fase 2 — Monetización, facturación y administración (decisión: Mercado Pago)

- **Pasarela elegida:** Mercado Pago (pagos únicos, suscripciones, webhooks y
  conciliación).
- **Alcance previsto:** venta de productos/cursos/herramientas, control de
  accesos, contabilidad de ingresos y gastos, comprobantes internos y panel de
  administración (productos, pedidos, suscripciones, comprobantes, reportes,
  reclamos).
- **Facturación inicial:** como aún no hay proveedor de facturación electrónica,
  el sistema generará comprobantes internos y reportes de ingresos, egresos,
  IGV, comisiones y reembolsos para que el contador emita las boletas/facturas
  oficiales. La integración con un OSE (Nubefact, Facturalo, Bizlinks u otro) se
  hará cuando el usuario elija proveedor, series y correlativos.
- **Tributación:** régimen MYPE; precios al público con IGV 18% incluido.
- **Reembolsos:** la política publicada en `reembolsos.html` ya está adaptada a
  la normativa peruana, al IGV y a Mercado Pago, con reglas por tipo de producto.
  Queda revisión legal y confirmación de las reglas comerciales finales.
- **Estado:** planificada; no iniciada. Depende de la cuenta de Mercado Pago y
  de la revisión legal/contable. Los precios de referencia ya están en el
  catálogo comercial, pendientes de aprobación y publicación.

### Fase 3 — Acceso seguro y cuentas Google

- **Administradores:** correo y contraseña con Supabase Auth, varios roles con
  permisos distintos, MFA y auditoría. La validación de sesión y permisos será
  automática en el servidor; no habrá credenciales fijas en el código.
- **Alumnos y clientes:** registro e inicio de sesión con Google; perfil
  editable (nombre, teléfono, foto, preferencias) con campos restringidos
  (correo, rol, pagos, certificados) y RLS.
- **Estado:** base iniciada en la Fase 1: perfiles, roles, permisos, RLS,
  auditoría y trigger de creación de perfil. Faltan MFA para administradores,
  panel de administración, invitaciones controladas y acciones de auditoría.

### Analítica

El proveedor de analítica está pendiente de decisión (por ejemplo Plausible o
Umami requieren cuenta y configuración de dominio). No se ha añadido ningún
script de rastreo de terceros; se definirá junto con la política de cookies y
consentimiento cuando exista cuenta.

## Alcance y estado de las integraciones

- Las herramientas no requieren cuenta y, en general, procesan datos en el
  navegador. No hay sincronización entre dispositivos ni recuperación de datos
  al limpiar el almacenamiento local.
- Las herramientas no tienen planes de pago ni cuotas de uso todavía. No hay
  cuentas, sincronización ni pasarela de pago; se mantienen salvaguardas
  técnicas para proteger el navegador y sus recursos.
- PROMPTIA, MARKETINGAI y NEGOCIAI usan plantillas y cálculos; no llaman a
  modelos externos de IA.
- Las calculadoras muestran estimaciones y LEGALDOC genera borradores; revisa
  tasas, normas y documentos antes de usarlos para tomar decisiones.
- PDFMASTER y QRBUSINESS sirven sus dependencias desde el repositorio. DOCUPRO
  requiere conexión a internet para cargar jsPDF y sus complementos desde CDN.
- El formulario de contacto usa `api/contact.js` para validar y enviar mensajes
  mediante Resend, con límite de frecuencia en Upstash Redis. El contenido del
  mensaje no se almacena en la aplicación; también prepara un mensaje de
  WhatsApp que la persona debe confirmar y enviar desde esa aplicación.
- El prototipo de Firebase en `tools/shared/` no está integrado, la
  autenticación está deshabilitada y esos archivos quedan excluidos del
  despliegue. Se reemplazará por Supabase en la Fase 1.
- En `sistemas/inventario-main`, la URL del despliegue de Google Apps
  Script se guarda en el navegador (`localStorage`, clave
  `sbm:inventario:scriptUrl`) y debe tener el formato
  `https://script.google.com/macros/s/.../exec`. `sg.js` conserva el marcador
  `REEMPLAZA_CON_TU_SPREADSHEET_ID`. La URL y el ID reales que existieron en
  commits anteriores deben considerarse expuestos: revoca/recrea el despliegue
  de Apps Script y revisa los permisos de la hoja de cálculo. Ver
  [docs/SEGURIDAD_APPS_SCRIPT.md](docs/SEGURIDAD_APPS_SCRIPT.md) para el
  procedimiento completo.

## Configuración de entorno y despliegue

El sitio se despliega como proyecto estático en Vercel con funciones en `api/`.
El dominio canónico de producción es **https://www.sbmtech.pe**; el dominio
apex `sbmtech.pe` redirige con 308 a `www` (configuración de dominios en
Vercel). `vercel.json` define las cabeceras de seguridad/CSP, el rewrite de
`/api/contact` y `/api/complaints`, y caché de assets. `.vercelignore` excluye
documentación, pruebas, scripts internos, markdown y código fuente no servido
(dashboard de OnTable, Apps Script, prototipo Firebase).

Variables de entorno necesarias en Vercel:

- `SUPABASE_URL`: URL del proyecto Supabase
  (`https://hlzviundqqvrdhdrfmno.supabase.co`).
- `SUPABASE_PUBLISHABLE_KEY`: publishable key pública (se usa también en
  `assets/js/supabase-config.js`).
- `SUPABASE_SECRET_KEY`: secret key/`service_role`, solo para funciones backend;
  nunca en el navegador ni en el repositorio.
- `RESEND_API_KEY`: clave privada de Resend (rotar la que fue compartida).
- `CONTACT_FROM_EMAIL`: remitente verificado en Resend para contacto.
- `CONTACT_TO_EMAIL` (opcional): destinatario de contacto; por defecto
  `sbm.tech.eirl@gmail.com`.
- `CONTACT_ALLOWED_ORIGINS` (opcional): orígenes permitidos separados por comas;
  por defecto `https://sbmtech.pe,https://www.sbmtech.pe`.
- `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`: credenciales REST de
  Upstash Redis para rate limiting y almacenamiento temporal (5 años) de
  reclamos. Contacto y reclamos fallan de forma cerrada si no están configuradas.
- `CLAIMS_FROM_EMAIL` (opcional): remitente para constancias; si falta usa
  `CONTACT_FROM_EMAIL`.
- `CLAIMS_TO_EMAIL` (opcional): destinatario interno de reclamos; si falta usa
  `CONTACT_TO_EMAIL` o `sbm.tech.eirl@gmail.com`.
- `CLAIMS_ALLOWED_ORIGINS` (opcional): orígenes permitidos para reclamos; si
  falta usa `CONTACT_ALLOWED_ORIGINS` o los orígenes por defecto.

Pasos recomendados para publicar:

1. Configurar las variables de entorno en Vercel (Preview y Production).
2. Verificar el dominio remitente en Resend.
3. Confirmar que `main` está desplegado en Vercel (último commit de Fase 0:
   `474c27a`) y completar la rotación de claves de Supabase y Resend.
4. Comprobar en producción: cabeceras CSP/HSTS en `/`, `/libro-reclamaciones.html`,
   `/tools/excelpro/` y demos; envío real de contacto; envío real de reclamo con
   constancia; respuestas 404/308 esperadas; `robots.txt` y `sitemap.xml`.
5. Para habilitar `cuenta.html`: aplicar la migración de Supabase, configurar
   Google OAuth y reemplazar el marcador de `assets/js/supabase-config.js` por
   la publishable key nueva.

Nunca publiques claves privadas en el navegador, en el repositorio ni en
variables `VITE_*`. La analítica de producción queda pendiente de proveedor.
Las variables previstas para Supabase, Google OAuth y Mercado Pago están
listadas en [docs/PLAN_FASES_1_3.md](docs/PLAN_FASES_1_3.md); todavía no se
configuran porque esas cuentas no existen.

## Documentación de producto

- [Catálogo comercial y académico](docs/CATALOGO_COMERCIAL_2026.md)
- [Plan de implementación Fases 1-3](docs/PLAN_FASES_1_3.md)
- [Perfil legal de SBM TECH](docs/PERFIL_LEGAL_2026.md)
- [Puesta en marcha de Supabase](supabase/README.md)
- [Seguridad de Google Apps Script](docs/SEGURIDAD_APPS_SCRIPT.md)

## Contacto

- Sitio web: <https://www.sbmtech.pe>
- Correo: [sbm.tech.eirl@gmail.com](mailto:sbm.tech.eirl@gmail.com)
- Teléfono y WhatsApp: [+51 973 012 326](https://wa.me/51973012326)
- Ubicación: Huancayo, Junín, Perú
- LinkedIn: [Joseph Eduardo Huatuco Buendia](https://www.linkedin.com/in/joseph-eduardo-huatuco-buendia-36737b399)
- Instagram: [softandbusinessmanagement](https://www.instagram.com/softandbusinessmanagement)
