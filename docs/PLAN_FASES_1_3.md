# Plan de implementación — Fases 1, 2 y 3

**Fecha:** 20 de diciembre de 2026  
**Alcance:** Supabase, cuentas y perfiles, catálogo, SBM Academy, Mercado Pago,
contabilidad, comprobantes, panel de administración, roles y acceso con Google.  
**Naturaleza:** plan técnico y funcional. No sustituye la revisión legal,
tributaria ni contable. Los precios y condiciones comerciales se definen en
[docs/CATALOGO_COMERCIAL_2026.md](CATALOGO_COMERCIAL_2026.md).

---

## 1. Estado de partida

| Elemento | Estado |
|---|---|
| Sitio público | Publicado en Vercel y dominio `www.sbmtech.pe` |
| Fase 0 | Commit `a8c03a4` desplegado; commit `78b5bef` (logo original) pendiente de push |
| Repositorio | `main` limpio, 1 commit adelante de `origin/main` al momento de este documento |
| Supabase | Sin proyecto |
| Google Cloud / OAuth | Sin proyecto |
| Mercado Pago | Sin cuenta de empresa |
| Resend | Sin cuenta; dominio comprado en PuntoPe / Punto.pe (confirmar) |
| Upstash Redis | Pendiente de configurar en Vercel |
| Vercel | Proyecto conectado a GitHub |
| Régimen tributario | MYPE |
| IGV | 18%, incluido en precios al público |
| Facturación electrónica | Sin proveedor, series ni correlativos |

**Regla de cierre:** antes de escribir código de la Fase 1 se debe hacer push del
commit `78b5bef` y verificar producción (logo, CSP, legales, `robots.txt`,
`sitemap.xml` y APIs). El código de la Fase 1 no se mezcla con el cierre de la
Fase 0. La parte de código de la Fase 0 se cierra con ese push. La operación
real de contacto y Libro de Reclamaciones requiere además configurar Resend
(dominio verificado) y Upstash Redis en Vercel; esos servicios son también
prerequisito para los correos y límites de la plataforma.

---

## 2. Decisiones confirmadas

| Tema | Decisión |
|---|---|
| Base de datos, autenticación y almacenamiento | Supabase |
| Hosting y funciones | Vercel, conectado a GitHub |
| Frontend | Mantener el sitio estático actual y añadir una capa de plataforma |
| Pagos | Mercado Pago |
| Moneda | Soles peruanos (PEN) |
| Facturación inicial | Reportes internos para el contador; integración con OSE después |
| Comprobantes oficiales | Emitidos fuera del sistema hasta definir proveedor |
| Alumnos y clientes | Registro e inicio de sesión con Google |
| Administradores | Correo y contraseña, roles distintos y validación automática de permisos |
| MFA para administradores | Recomendado y obligatorio antes de producción |
| Catálogo | Todas las líneas de servicio y SBM Academy; precios pendientes |
| Herramientas | La mayoría gratuitas; funciones Pro se definen una por una |
| Analítica | Diferida; no se instala ningún rastreador todavía |

---

## 3. Arquitectura propuesta

### 3.1 Vista general

```text
Navegador
  ├── Sitio público estático (landing, legales, herramientas, demos)
  ├── Páginas de plataforma (/productos, /academia, /cuenta, /admin)
  └── Supabase JS (auth, perfiles, catálogo, progreso)
          │
          ▼
Supabase
  ├── Auth (Google OAuth + email/contraseña para administradores)
  ├── PostgreSQL + Row Level Security (RLS)
  ├── Storage (avatares, materiales, comprobantes, certificados)
  └── Funciones SQL y triggers controlados

Vercel
  ├── Funciones /api/* para operaciones sensibles
  ├── Webhooks de Mercado Pago
  ├── Integración con Resend y Upstash
  └── Tareas programadas (conciliación, recordatorios)
```

### 3.2 Por qué no reescribir las 20 herramientas

Las herramientas actuales funcionan y son el principal activo público. La
plataforma se construye **alrededor** de ellas: cuentas, catálogo, cursos,
pagos y panel. No se migran a otro framework en la primera fase. Si el catálogo
dinámico o el aula virtual crecen, se evalúa Astro o Next.js para las páginas
nuevas, sin tocar las herramientas.

### 3.3 Páginas nuevas previstas

| Ruta | Contenido | Acceso |
|---|---|---|
| `/productos/` | Catálogo comercial por línea | Público |
| `/productos/[slug]/` | Detalle, entregables y compra/cotización | Público |
| `/academia/` | Cursos y programas | Público |
| `/academia/[slug]/` | Detalle del curso, temario y precio | Público |
| `/cuenta/` | Perfil, cursos, compras y certificados | Alumno/cliente |
| `/academia/aula/[curso]/` | Lecciones y progreso | Inscrito |
| `/verificar-certificado/` | Validación por código | Público |
| `/admin/` | Panel de administración | Administrador |
| `/admin/productos/` | CRUD de productos y precios | Administrador |
| `/admin/cursos/` | CRUD de cursos y lecciones | Administrador/contenido |
| `/admin/pedidos/` | Pedidos, pagos y reembolsos | Administrador/soporte |
| `/admin/contabilidad/` | Ingresos, egresos, IGV y reportes | Administrador/contador |
| `/admin/usuarios/` | Roles y permisos | Superadministrador |

Las páginas públicas de producto y curso pueden generarse como HTML estático a
partir de un archivo de catálogo o de la base de datos. Para el MVP se prioriza
SEO y velocidad: páginas estáticas con datos controlados; el panel actualiza la
base y la publicación se hace con un proceso de build o una función de
revalidación.

### 3.4 Seguridad de la arquitectura

- La `service_role` de Supabase **solo** se usa en funciones de Vercel; nunca en
  el navegador.
- La `anon key` puede ser pública porque RLS protege los datos.
- Las compras, pagos, roles, entitlements y comprobantes se escriben solo desde
  backend o webhooks.
- El frontend no decide si un usuario tiene acceso; lo valida el servidor y RLS.
- Los webhooks verifican firma, idempotencia y estado real en Mercado Pago.
- Los administradores usan MFA y sesiones con expiración; las acciones quedan en
  auditoría.
- Los archivos se guardan en buckets privados con URLs firmadas.
- Se actualiza la CSP para permitir solo los dominios necesarios de Supabase,
  Google y Mercado Pago.

---

## 4. Modelo de datos MVP

El esquema definitivo se escribirá como migraciones SQL en `supabase/migrations/`
cuando el proyecto exista. Esta es la propuesta funcional.

### 4.1 Identidad y permisos

| Tabla | Propósito | Campos clave |
|---|---|---|
| `profiles` | Perfil público y de contacto | `id` (auth.users), `full_name`, `phone`, `avatar_url`, `city`, `preferences`, `created_at` |
| `user_roles` | Roles por usuario | `user_id`, `role`, `granted_by`, `granted_at` |
| `role_permissions` | Permisos por rol | `role`, `permission` |
| `audit_log` | Auditoría de acciones | `actor_id`, `action`, `entity`, `entity_id`, `metadata`, `created_at` |

**Roles iniciales:** `superadmin`, `admin`, `contador`, `soporte`, `contenido`,
`cliente`, `alumno`.

Un usuario puede tener más de un rol. Los permisos se validan con una función
SQL `has_permission(uid, permission)` y con comprobaciones en las funciones de
Vercel. No se usan contraseñas ni roles escritos en el código.

### 4.2 Catálogo

| Tabla | Propósito | Campos clave |
|---|---|---|
| `product_lines` | Líneas comerciales | `slug`, `name`, `description`, `sort_order` |
| `products` | Productos, servicios y cursos | `slug`, `line_id`, `name`, `summary`, `description`, `sale_mode`, `status`, `requires_quote`, `metadata` |
| `product_prices` | Precio vigente e histórico | `product_id`, `currency`, `gross_amount_cents`, `igv_rate`, `price_includes_igv`, `valid_from`, `valid_to` |
| `product_media` | Imágenes y documentos | `product_id`, `storage_path`, `alt_text`, `sort_order` |
| `service_requests` | Solicitudes de cotización | `id`, `product_id`, `user_id`, `name`, `email`, `phone`, `message`, `status`, `created_at` |

**Regla de precios:** se guardan importes en centavos para evitar errores de
redondeo. Si el precio incluye IGV, se calcula:

```text
base = round(gross / 1.18)
igv  = gross - base
```

Cada pedido guarda una copia del precio, la tasa y el desglose para conservar el
histórico aunque el catálogo cambie.

### 4.3 SBM Academy

| Tabla | Propósito | Campos clave |
|---|---|---|
| `courses` | Curso vendible | `product_id`, `level`, `hours`, `requirements`, `learning_outcomes` |
| `course_modules` | Módulos | `course_id`, `title`, `sort_order` |
| `lessons` | Lecciones | `module_id`, `title`, `content`, `video_provider`, `video_ref`, `duration_minutes`, `sort_order`, `is_preview` |
| `lesson_resources` | Materiales | `lesson_id`, `storage_path`, `title`, `resource_type` |
| `enrollments` | Inscripción | `user_id`, `course_id`, `order_id`, `status`, `started_at`, `completed_at` |
| `lesson_progress` | Avance | `user_id`, `lesson_id`, `status`, `seconds_watched`, `completed_at` |
| `certificates` | Certificado emitido | `user_id`, `course_id`, `code`, `level`, `hours`, `issued_at`, `pdf_path`, `status` |
| `certificate_verifications` | Validación pública | `code`, `certificate_id`, `verified_at`, `ip_hash` |

**Reglas:**

- Un alumno solo ve lecciones de cursos en los que tiene `enrollment` activo.
- El progreso se escribe con RLS y validación de inscripción.
- El certificado se emite cuando se cumplen los requisitos definidos.
- El código de verificación es único y no permite inferir datos personales.
- La página pública de verificación muestra nombre, curso, nivel, horas, fecha y
  estado, no el historial completo.

### 4.4 Pedidos, pagos y accesos

| Tabla | Propósito | Campos clave |
|---|---|---|
| `orders` | Pedido | `id`, `user_id`, `status`, `currency`, `subtotal_cents`, `igv_cents`, `total_cents`, `external_reference`, `created_at` |
| `order_items` | Detalle | `order_id`, `product_id`, `quantity`, `unit_price_cents`, `igv_rate`, `igv_cents`, `total_cents`, `metadata` |
| `payments` | Pago recibido | `order_id`, `provider`, `provider_payment_id`, `status`, `amount_cents`, `fee_cents`, `net_cents`, `paid_at`, `raw_status` |
| `subscriptions` | Suscripción | `user_id`, `product_id`, `provider_preapproval_id`, `status`, `next_payment_at`, `canceled_at` |
| `entitlements` | Acceso otorgado | `user_id`, `product_id`, `course_id`, `source_order_id`, `starts_at`, `ends_at`, `status` |
| `coupons` | Descuentos | `code`, `type`, `value`, `valid_from`, `valid_to`, `max_uses`, `uses` |
| `mp_webhook_events` | Idempotencia | `provider_event_id`, `topic`, `payload`, `processed_at`, `status` |
| `refunds` | Devoluciones | `order_id`, `payment_id`, `amount_cents`, `reason`, `status`, `processed_by`, `processed_at` |

**Estados de pedido:** `draft`, `pending_payment`, `paid`, `processing`,
`completed`, `cancelled`, `refunded`, `partially_refunded`.

**Estados de pago:** `pending`, `approved`, `rejected`, `refunded`,
`charged_back`, `cancelled`.

**Estados de entitlement:** `active`, `expired`, `revoked`, `pending`.

### 4.5 Contabilidad y comprobantes

| Tabla | Propósito | Campos clave |
|---|---|---|
| `expense_categories` | Categorías de egreso | `name`, `type`, `active` |
| `expenses` | Egreso | `supplier`, `supplier_ruc`, `category_id`, `document_type`, `document_number`, `net_cents`, `igv_cents`, `total_cents`, `paid_at`, `payment_method`, `receipt_path`, `notes` |
| `comprobantes` | Comprobante interno u oficial | `order_id`, `type`, `series`, `number`, `customer_name`, `customer_document`, `net_cents`, `igv_cents`, `total_cents`, `status`, `provider`, `provider_id`, `pdf_path`, `xml_path`, `issued_at` |
| `accounting_periods` | Cierres mensuales | `year`, `month`, `status`, `closed_at`, `closed_by` |

**Comprobantes en la primera etapa:**

- El sistema genera un **comprobante interno** con código propio y desglose de
  IGV, claramente marcado como documento interno.
- El contador emite la boleta o factura electrónica oficial con el proveedor que
  corresponda.
- Cuando se integre un OSE, el sistema enviará los datos y guardará el PDF/XML
  oficiales, series y correlativos.
- No se simulará una boleta o factura oficial sin autorización del proveedor.

### 4.6 Invitaciones y eventos (módulo posterior)

| Tabla | Propósito |
|---|---|
| `events` | Evento: tipo, fecha, lugar, cliente |
| `invitations` | Invitación publicada, slug, modalidad, vigencia |
| `invitation_guests` | Invitados y tokens de acceso |
| `invitation_rsvps` | Confirmaciones y respuestas |
| `invitation_media` | Fotos, música y recursos |
| `invitation_exports` | PDF o galería entregada |

Este módulo se implementa después del núcleo de cuentas, catálogo y pagos. En el
primer lanzamiento, SBM Invitations se vende como servicio cotizado.

---

## 5. Roles y permisos

### 5.1 Matriz inicial

| Acción | Superadmin | Admin | Contador | Soporte | Contenido | Cliente | Alumno |
|---|---:|---:|---:|---:|---:|---:|---:|
| Gestionar roles | Sí | No | No | No | No | No | No |
| Ver usuarios | Sí | Sí | No | Sí | No | Solo su perfil | Solo su perfil |
| Editar productos/precios | Sí | Sí | No | No | Sí | No | No |
| Ver pedidos | Sí | Sí | Sí | Sí | No | Solo los suyos | Solo los suyos |
| Reembolsar | Sí | Sí | No | No | No | No | No |
| Ver egresos | Sí | Sí | Sí | No | No | No | No |
| Emitir comprobante interno | Sí | Sí | Sí | No | No | No | No |
| Ver reportes contables | Sí | Sí | Sí | No | No | No | No |
| Gestionar cursos | Sí | Sí | No | No | Sí | No | No |
| Ver auditoría | Sí | No | No | No | No | No | No |
| Ver reclamos | Sí | Sí | No | Sí | No | No | No |

Los permisos finos se guardan en `role_permissions` y se validan en el servidor.
La matriz es una propuesta inicial; se ajusta con el usuario.

### 5.2 Acceso de administradores

1. El superadministrador invita por correo desde Supabase Auth o el panel.
2. El administrador define su contraseña mediante un enlace seguro.
3. Se activa MFA (TOTP) para roles administrativos.
4. En cada inicio de sesión, el servidor valida el JWT, el rol y el permiso.
5. Las acciones sensibles se registran en `audit_log`.
6. No hay registro público de administradores ni contraseñas compartidas.

**Sobre “credenciales con validación automática”:** se implementará como
autenticación real de Supabase, no como una contraseña fija en el código. El
sistema valida automáticamente la sesión, el rol y los permisos en cada acción.
La primera cuenta administrativa se crea de forma controlada y luego se invita a
las demás.

### 5.3 Acceso de alumnos y clientes

- Registro e inicio de sesión con Google (Supabase Auth + Google OAuth).
- Perfil editable: nombre, teléfono, ciudad, foto, preferencias y consentimiento
  de comunicaciones.
- Campos restringidos: correo, rol, estado de inscripción, pagos, certificados,
  fechas de auditoría y cualquier dato fiscal.
- Límite de ediciones y validación de tamaño/formato para evitar abuso.
- El correo de Google se considera verificado; no se permite cambiarlo desde el
  perfil.
- El alumno puede solicitar eliminación o exportación de sus datos.
- Si se requiere compra como empresa, se solicitan RUC y razón social en el
  checkout, no en el perfil público.

---

## 6. Fase 1 — Plataforma y catálogo

### 6.1 Entregables

1. Proyecto Supabase creado y migraciones aplicadas.
2. Auth con Google para alumnos y correo/contraseña para administradores.
3. Perfiles y roles con RLS.
4. Catálogo de las 11 líneas y productos/servicios.
5. Páginas públicas de productos y Academia.
6. Inscripción a cursos gratuitos y progreso de lecciones.
7. Panel básico de usuarios, productos, cursos e inscripciones.
8. Certificados privados con código de verificación.
9. Formularios de cotización para servicios personalizados.
10. Pruebas de RLS, auth, catálogo y progreso.

### 6.2 Orden de trabajo

| Etapa | Trabajo | Criterio de aceptación |
|---|---|---|
| 1A | Supabase, esquema, RLS, auth, perfiles | Un alumno entra con Google y solo ve su perfil; un admin entra con correo/contraseña y ve el panel |
| 1B | Catálogo y páginas públicas | Las 11 líneas y los cursos se muestran con estados y precios controlados |
| 1C | Academia y progreso | Un alumno inscrito ve lecciones, marca avance y obtiene certificado de prueba |
| 1D | Panel básico y solicitudes | Admin gestiona productos, cursos, usuarios e inscripciones; las solicitudes quedan registradas |
| 1E | Pruebas y documentación | RLS probado con dos alumnos y dos roles; documentación de operación |

### 6.3 Fuera de alcance de la Fase 1

- Cobros reales con Mercado Pago (Fase 2).
- Facturación electrónica oficial (Fase 2/OSE).
- Constructor automático de invitaciones.
- App móvil.
- Analítica de terceros.
- Migración de las 20 herramientas a otro framework.

---

## 7. Fase 2 — Pagos, contabilidad y administración

### 7.1 Mercado Pago

**Pagos únicos:** Checkout Pro.

1. El backend crea una preferencia con `order_id` como `external_reference`.
2. El usuario es redirigido a Mercado Pago.
3. El webhook recibe el evento y verifica la firma.
4. El backend consulta el pago real en la API de Mercado Pago.
5. Si está aprobado, actualiza `orders`, `payments` y `entitlements`.
6. Se envía correo de confirmación con Resend.

**Suscripciones:** se evaluará la modalidad disponible en la cuenta Perú
(`preapproval`). Si no está disponible o no conviene, se usará pago manual
mensual/anual con recordatorios y links de pago. No se promete una función antes
de probarla en la cuenta real.

**Seguridad de webhooks:**

- Verificar `x-signature` con el secreto de Mercado Pago.
- Validar `data.id` y el tipo de evento.
- Consultar el recurso en la API, no confiar solo en el payload.
- Guardar `provider_event_id` único para idempotencia.
- Responder `200` rápido y procesar de forma segura.
- Registrar errores y reintentos.

### 7.2 Precios e IGV

- Los precios al público incluyen IGV (18%).
- Se guarda el desglose `base`, `igv` y `total` en cada pedido.
- Se permite tasa 0 o exoneración con motivo, si el contador lo confirma.
- Los precios históricos no se sobrescriben: se crea una nueva vigencia.
- Los descuentos y cupones se registran antes del cálculo de IGV.
- Las comisiones de Mercado Pago se registran como egreso/gasto financiero, no
  como reducción del precio de venta.

### 7.3 Contabilidad y reportes

Reportes mínimos:

- Ventas del día, mes y año.
- Ventas por producto, línea y curso.
- IGV de ventas.
- Egresos por categoría.
- IGV de compras/gastos.
- Utilidad bruta estimada.
- Comisiones de Mercado Pago.
- Reembolsos y notas de crédito internas.
- Suscripciones activas, por vencer y canceladas.
- Cuentas por cobrar (servicios cotizados/contratos).
- Conciliación Mercado Pago vs. pedidos.
- Exportación CSV y PDF.

**Flujo de comprobantes:**

1. Pedido pagado.
2. El sistema genera un comprobante interno con desglose.
3. El contador revisa y emite la boleta/factura oficial.
4. Se registra el número oficial y se adjunta PDF/XML.
5. El cliente puede descargar el comprobante desde su cuenta.
6. Si hay reembolso, se emite nota de crédito según corresponda.

**Integración con OSE:** se hará cuando el usuario defina proveedor (Nubefact,
Facturalo, Bizlinks u otro), series, correlativos y tratamiento de IGV. Hasta
entonces, el sistema no emitirá comprobantes oficiales.

### 7.4 Reembolsos y cancelaciones

- Se alinean con la política publicada y con Mercado Pago.
- El admin solicita el reembolso total o parcial.
- El backend llama a la API de Mercado Pago y registra el resultado.
- Se revoca o ajusta el entitlement.
- Se registra el motivo y la nota de crédito interna.
- Se notifica al cliente.
- Los contracargos se gestionan como incidencia y suspenden el acceso mientras
  se resuelven.

Las reglas concretas por tipo de producto (curso, herramienta, servicio,
invitación) deben definirse antes de publicar la política definitiva.

### 7.5 Panel de administración

Módulos:

- Dashboard de ventas, ingresos, egresos, IGV y pedidos pendientes.
- Productos, precios, medios y estados.
- Cursos, módulos, lecciones y recursos.
- Pedidos, pagos, reembolsos y conciliación.
- Suscripciones y entitlements.
- Usuarios, roles y permisos.
- Egresos y comprobantes.
- Reportes y exportaciones.
- Reclamos y solicitudes.
- Configuración de empresa, IGV, series y correos.
- Auditoría.

### 7.6 Orden de trabajo

| Etapa | Trabajo | Criterio de aceptación |
|---|---|---|
| 2A | Pedidos, checkout y webhooks | Un pago de prueba aprobado crea pedido, pago y acceso; un rechazo no otorga acceso |
| 2B | Entitlements y suscripciones | El acceso se activa, expira y revoca correctamente |
| 2C | Egresos, comprobantes internos y reportes | El contador obtiene ventas, gastos, IGV y conciliación en CSV/PDF |
| 2D | Reembolsos y panel completo | Un reembolso total/parcial actualiza pedido, pago y acceso |
| 2E | Integración OSE | Un comprobante oficial se emite y se guarda con PDF/XML, si el proveedor está definido |

---

## 8. Fase 3 — Acceso seguro, Google y madurez

La autenticación base se implementa desde la Fase 1. La Fase 3 completa la
seguridad y la experiencia de cuenta.

### 8.1 Entregables

1. MFA obligatorio para administradores.
2. Invitaciones controladas y revocación de accesos.
3. Matriz de permisos completa y auditoría.
4. Perfil de alumno con Google y campos restringidos.
5. Exportación y eliminación de datos personales.
6. Revisión de RLS con pruebas automatizadas.
7. Alertas de accesos y acciones sensibles.
8. Documentación de operación y respuesta a incidentes.

### 8.2 Criterios de aceptación

- Un alumno no puede leer ni modificar datos de otro.
- Un admin no puede asignarse roles sin permiso.
- Un contador no puede modificar precios ni roles.
- Un usuario suspendido pierde acceso a cursos y compras.
- Toda acción administrativa sensible queda auditada.
- El correo y el rol no se pueden cambiar desde el perfil.
- La eliminación de cuenta revoca accesos y conserva solo lo exigido por ley.

---

## 9. Variables de entorno y secretos

### 9.1 Supabase

| Variable | Dónde se usa | Público |
|---|---|---|
| `SUPABASE_URL` | Frontend y backend | Sí |
| `SUPABASE_ANON_KEY` | Frontend | Sí (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo funciones de Vercel | **No** |
| `SUPABASE_JWT_SECRET` | Solo si se valida JWT manualmente | **No** |

### 9.2 Google OAuth

| Variable | Dónde se usa | Público |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Configuración de Supabase | Sí |
| `GOOGLE_CLIENT_SECRET` | Configuración de Supabase | **No** |

El secreto se guarda en Supabase, no en el frontend ni en el repositorio.

### 9.3 Mercado Pago

| Variable | Dónde se usa | Público |
|---|---|---|
| `MP_PUBLIC_KEY` | Frontend, si se usa checkout embebido | Sí |
| `MP_ACCESS_TOKEN` | Solo backend | **No** |
| `MP_WEBHOOK_SECRET` | Solo backend | **No** |
| `MP_CLIENT_ID` / `MP_CLIENT_SECRET` | Solo backend, si se usa OAuth | **No** |

### 9.4 Servicios existentes

- `RESEND_API_KEY`
- `CONTACT_FROM_EMAIL`
- `CONTACT_TO_EMAIL`
- `CONTACT_ALLOWED_ORIGINS`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `CLAIMS_FROM_EMAIL`, `CLAIMS_TO_EMAIL`, `CLAIMS_ALLOWED_ORIGINS`

### 9.5 Reglas

- No subir `.env` al repositorio.
- No usar variables `VITE_*` para secretos.
- No pegar claves en el chat.
- Configurar Production y Preview en Vercel.
- Rotar claves si se exponen.
- Separar credenciales de prueba y producción de Mercado Pago.

---

## 10. Requisitos externos y pasos para el usuario

### 10.1 Supabase

1. Crear una cuenta en <https://supabase.com>.
2. Crear una organización y un proyecto.
3. Región recomendada: **South America (São Paulo)** por cercanía a Perú.
4. Guardar la contraseña de la base de datos en un gestor seguro.
5. Copiar `Project URL` y `anon public key`.
6. No enviar la `service_role key` por chat; se configura directamente en Vercel.
7. Configurar Auth:
   - Site URL: `https://www.sbmtech.pe`
   - Redirect URLs: `https://www.sbmtech.pe/**`,
     `https://sbmtech.pe/**`, `http://localhost:8000/**`
   - Proveedor Google.
8. Crear los buckets de Storage y sus políticas.

### 10.2 Google Cloud

1. Crear un proyecto en <https://console.cloud.google.com>.
2. Configurar la pantalla de consentimiento OAuth:
   - Tipo: External.
   - Scopes básicos: `openid`, `email`, `profile`.
   - Correo de soporte y datos de la empresa.
3. Crear un cliente OAuth de tipo **Web application**.
4. Agregar el redirect URI de Supabase:
   `https://<project-ref>.supabase.co/auth/v1/callback`.
5. Agregar orígenes autorizados:
   `https://www.sbmtech.pe`, `https://sbmtech.pe`,
   `http://localhost:8000`.
6. Copiar `Client ID` y `Client Secret` en Supabase → Auth → Providers → Google.
7. Publicar la app cuando esté lista para producción.

### 10.3 Mercado Pago

1. Crear o completar la cuenta de empresa a nombre de SBM TECH.
2. Verificar identidad, RUC y cuenta bancaria.
3. Crear una aplicación en el panel de desarrolladores.
4. Obtener credenciales de prueba y producción.
5. Configurar la URL de webhook:
   `https://www.sbmtech.pe/api/mp/webhook`.
6. Probar con usuarios de prueba antes de cobrar.
7. Confirmar si se usarán pagos únicos, suscripciones o ambos.

### 10.4 Resend y dominio

1. Crear una cuenta en <https://resend.com>.
2. Agregar el dominio `sbmtech.pe`.
3. Copiar los registros DNS que indique Resend y agregarlos en el panel del
   registrador (PuntoPe / Punto.pe; confirmar el nombre exacto).
4. Verificar SPF, DKIM y DMARC.
5. Crear una API key y configurarla en Vercel.
6. Usar un remitente como `SBM TECH <contacto@sbmtech.pe>`.

### 10.5 Upstash

1. Crear una base Redis.
2. Copiar `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`.
3. Configurarlas en Vercel para contacto, reclamos y límites de la plataforma.

### 10.6 Vercel

1. Confirmar que el proyecto está conectado al repositorio correcto.
2. Configurar las variables de entorno en Production y Preview.
3. Hacer push del commit pendiente de la Fase 0.
4. Verificar el despliegue.
5. Configurar el dominio `www.sbmtech.pe` y la redirección desde el apex.

### 10.7 Legal y contable

1. Enviar el texto de la minuta y confirmar representante legal, DNI y cargo.
2. Confirmar actividad económica/CIIU.
3. Confirmar régimen MYPE y tratamiento de IGV.
4. Definir si el contador emitirá boletas/facturas fuera del sistema o si se
   integrará un OSE.
5. Definir series y correlativos si se integra facturación electrónica.
6. Revisar términos, privacidad, cookies y reembolsos antes de cobrar.
7. Definir retención de datos de alumnos, invitados y comprobantes.

---

## 11. Plan de pruebas

### 11.1 Pruebas automatizadas

- Cálculo de IGV y precios con centavos.
- Transiciones de estado de pedido, pago, suscripción y entitlement.
- Firma y idempotencia de webhooks.
- Validación de cupones y descuentos.
- Generación de códigos de certificado.
- Reglas de negocio de reembolsos.
- Validadores de enlaces, SEO y accesibilidad de páginas nuevas.

### 11.2 Pruebas de seguridad

- RLS con alumno A, alumno B, admin, contador y soporte.
- Acceso a lecciones sin inscripción.
- Intento de cambiar rol o correo desde el perfil.
- Acceso a egresos y comprobantes sin permiso.
- Webhook con firma inválida o evento repetido.
- Fuerza bruta y límites de frecuencia.
- Archivos privados y URLs firmadas.
- CSP y cabeceras en producción.

### 11.3 Pruebas manuales

- Registro con Google y edición de perfil.
- Compra de curso con pago aprobado, rechazado y pendiente.
- Reembolso total y parcial.
- Emisión de comprobante interno y exportación.
- Verificación pública de certificado.
- Recuperación de acceso de administrador.
- Eliminación/exportación de datos.

---

## 12. Secuencia recomendada

| Hito | Dependencia | Resultado | Estado |
|---|---|---|---|
| 0. Cerrar Fase 0 | Push a `main` | Producción con logo original y Fase 0 verificada | Hecho (`474c27a`) |
| 1. Crear cuentas | Usuario | Supabase, Google Cloud, Mercado Pago y Resend disponibles | Supabase creado; faltan las demás |
| 2. Fase 1A | Supabase | Auth, perfiles, RLS y catálogo | Migraciones `0001` y `0002` listas; faltan claves rotadas, Google OAuth y publicar la publishable key |
| 3. Fase 1B | Fase 1A | Academia, progreso y certificados | Esquema y RLS listos en `0002`; falta contenido, aula y flujo de emisión |
| 4. Fase 2A | Mercado Pago | Checkout, webhooks y accesos | Pendiente de cuenta Mercado Pago |
| 5. Fase 2B | Contabilidad | Egresos, comprobantes internos y reportes | Pendiente |
| 6. Fase 2C | Proveedor OSE | Facturación electrónica oficial | Pendiente de proveedor, series y correlativos |
| 7. Fase 3 | Fases 1-2 | MFA, auditoría, perfil Google y madurez | Base de roles/auditoría/perfil Google iniciada en `0001` |

No se fijan fechas en este documento porque dependen de la creación de cuentas,
la definición de precios y la revisión legal/contable.

---

## 13. Preguntas abiertas

1. ~~¿Cuál es el texto completo de la minuta y quién es el representante legal
   (nombre, DNI y cargo)?~~ Resuelto: Joseph Eduardo Huatuco Buendia,
   Titular-Gerente; ver `docs/PERFIL_LEGAL_2026.md`.
2. ¿Cuál es la actividad económica/CIIU principal? (pendiente de ficha RUC)
3. ¿El dominio está registrado en PuntoPe o Punto.pe? ¿Quién administra el DNS?
4. ~~¿Cuáles serán los precios de los primeros cuatro cursos y de los paquetes de
   invitaciones?~~ Hay precios de referencia en el catálogo; falta aprobar alcance
   y confirmar con contabilidad.
5. ¿Qué funciones Pro se activarán primero y con qué límites?
6. ¿Los cursos serán en vivo, grabados o mixtos? ¿Dónde se alojarán los videos?
7. ~~¿Quién firmará los certificados y con qué cargo?~~ Resuelto: el gerente,
   Joseph Eduardo Huatuco Buendia, Titular-Gerente.
8. ¿Qué correos serán administradores y qué rol tendrá cada uno?
9. ¿La cuenta de Mercado Pago será solo pagos únicos o también suscripciones?
10. ~~¿Qué reglas de reembolso se aplicarán a cursos, herramientas, servicios e
    invitaciones?~~ Política publicada en `reembolsos.html`; falta revisión legal
    y confirmación comercial final.
11. ¿Se emitirá boleta/factura por toda venta o solo cuando el cliente la
    solicite?
12. ¿Se migrarán los reclamos de Redis a Supabase para gestionarlos desde el
    panel?
13. ¿Se usará Google Workspace o Gmail para las cuentas administrativas?
14. ¿Se requiere facturación en dólares o solo soles?
15. ¿Se quiere una app móvil o primero una web responsive?
