# SBM TECH E.I.R.L.

Sitio web estático de SBM TECH y catálogo de herramientas digitales.

## Abrir el sitio

Desde la raíz del proyecto, ejecuta:

```bash
python3 -m http.server 8000
```

Luego visita `http://localhost:8000`.

## Estado de las herramientas

- **EXCELPRO** (`tools/excelpro/`): operaciones de Excel y CSV procesadas en el navegador.
- **DOCUPRO** (`tools/docupro/`): generación local de PDFs para cotizaciones, proformas y órdenes de servicio.
- **PDFMASTER, COTIZAPRO, CALCULAPRO, CONSTRUCALC, PROMPTIA, MARKETINGAI y QRBUSINESS**: herramientas web para editar PDFs, preparar cotizaciones, calcular, generar borradores y crear códigos QR.

Los flujos gratuitos trabajan en el navegador. Consulta [el alcance y las limitaciones de cada herramienta](tools/README.md). Los planes de pago todavía no están conectados. El formulario de contacto se procesa con una función de Vercel y envía el mensaje mediante Resend; además, prepara el mismo texto en WhatsApp para que la persona confirme el envío desde esa aplicación.

### Configuración del formulario de contacto (Vercel)

Configura estas variables en Vercel antes de desplegar:

- `RESEND_API_KEY`: clave privada de Resend.
- `CONTACT_FROM_EMAIL`: remitente verificado en Resend.
- `CONTACT_TO_EMAIL` (opcional): dirección destinataria; por defecto, `sbm.tech.eirl@gmail.com`.
- `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`: credenciales REST de Upstash Redis para limitar a cinco envíos por IP cada 60 segundos. El servicio falla de forma cerrada si estas variables no están configuradas.
- `CONTACT_ALLOWED_ORIGINS` (opcional): lista de orígenes permitidos separados por comas. Por defecto: `https://sbmtech.pe,https://www.sbmtech.pe`.

El endpoint no guarda el contenido del mensaje: lo valida y lo entrega a Resend. Nunca publiques ni envíes las claves privadas al navegador o al repositorio.

### Libros de reclamaciones

- `libro-reclamaciones.html` y `Sistemas Excel/gimnasio-gestion/dma-demos/reclamaciones.html` son vistas previas sin CAPTCHA.
- Ninguna de las dos páginas envía ni almacena reclamaciones o archivos. El formulario de SBM TECH no debe presentarse como canal oficial activo hasta conectar y probar un proceso de recepción, constancia y conservación de registros.
- La página de DMA GYM es una demostración; su RUC y razón social están pendientes de confirmación.

### Firebase

El prototipo en `tools/shared/` no está integrado en el sitio estático y la autenticación permanece deshabilitada hasta configurar Firebase y un proceso de compilación que suministre `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` y `VITE_FIREBASE_APP_ID`. `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` y `VITE_FIREBASE_MEASUREMENT_ID` solo son necesarios para los servicios Firebase que los utilicen. No se deben incluir claves administrativas ni secretos de servidor en variables `VITE_*`.

## Estructura

```text
index.html                 Sitio principal
assets/css/                Estilos del sitio
assets/js/                 Navegación, formulario y efectos
tools/excelpro/            Herramienta Excel/CSV
tools/docupro/             Generador de documentos PDF
tools/pdfmaster/           Herramientas locales para PDF
tools/cotizapro/           Generador de cotizaciones imprimibles
tools/calculapro/          Calculadoras financieras y comerciales
tools/construcalc/         Estimaciones de materiales
tools/promptia/            Generador de prompts
tools/marketingai/         Generador de borradores comerciales
tools/qrbusiness/          Generador de códigos QR
tools/shared/              Prototipo de autenticación y suscripciones
```

`tools/shared/` requiere credenciales y una configuración de servicios antes de integrarse con las aplicaciones.
