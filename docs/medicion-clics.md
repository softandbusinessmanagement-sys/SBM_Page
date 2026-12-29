# Medidor de clics de WhatsApp · SBM TECH

## Qué mide

Cuenta los clics reales que abren WhatsApp desde las páginas de SBM TECH (enlaces `wa.me` y ventanas `window.open` de los formularios). No usa cookies ni guarda datos personales: solo registra el tipo de evento (`whatsapp`) y el nombre de la demo/página (`data-medidor` del `<body>` o la ruta).

Archivos:
- `assets/js/medidor.js`: se carga en la landing, servicios, anuncios, pago y en todas las demos. Escucha clics en enlaces de WhatsApp y envuelve `window.open` para contar los formularios que abren WhatsApp.
- `api/track.js`: función serverless `/api/track` (rewrite en `vercel.json`).
  - `POST /api/track` `{ "event": "whatsapp", "source": "xians-hotel" }` → suma 1 en Upstash Redis. Si Upstash no está configurado responde `202` y no interrumpe la navegación.
  - `GET /api/track?ping=1` → estado del servicio.
  - `GET /api/track?stats=1&token=TOKEN` → panel HTML con totales por demo y últimos 14 días. Con `&format=json` devuelve JSON.
- `tests/track-api.test.js`: pruebas del endpoint.

## Configuración en Vercel

Variables de entorno necesarias para guardar y ver las métricas:

- `UPSTASH_REDIS_REST_URL` (la misma que usa `api/contact.js`).
- `UPSTASH_REDIS_REST_TOKEN` (la misma que usa `api/contact.js`).
- `ANALYTICS_TOKEN`: token privado para abrir el panel de métricas. Usa una cadena larga y no la publiques en el sitio.

Opcional: `TRACK_ALLOWED_ORIGINS` (lista separada por comas) si se sirve desde otro dominio. Por defecto acepta `https://sbmtech.pe`, `https://www.sbmtech.pe` y `localhost` para pruebas.

## Cómo consultar las métricas

1. Abre en el navegador:
   `https://www.sbmtech.pe/api/track?stats=1&token=TU_ANALYTICS_TOKEN`
2. Verás una tabla con los clics por demo/evento, por ejemplo `whatsapp:xians-hotel`, `whatsapp:finca-madero`, `whatsapp:anuncios`.
3. Para integrarlo a un panel propio: `https://www.sbmtech.pe/api/track?stats=1&format=json&token=TU_ANALYTICS_TOKEN`.

Claves en Redis:
- `sbm:track:total` (hash `evento:demo → clics`).
- `sbm:track:day:AAAA-MM-DD` (hash diario, expira a los 60 días).

## Cómo agregar el medidor a una página nueva

1. Añade `data-medidor="nombre-corto"` al `<body>`.
2. Antes de `</body>` agrega:
   `<script src="ruta/a/assets/js/medidor.js?v=20261229a" defer></script>`
3. Listo: los botones de WhatsApp de esa página aparecerán en el panel con el nombre indicado.

## Vistas previas sociales

Las imágenes 1200×630 para compartir por WhatsApp/Facebook están en `assets/images/og/*.jpg` (capturas reales de cada página) y se enlazan con `og:image` y `twitter:image`. Al añadir una página nueva, captura su portada a 1200×630, guárdala en esa carpeta y agrega las etiquetas OG/Twitter correspondientes.

## Notas

- Si el visitante bloquea scripts o el endpoint falla, la navegación a WhatsApp sigue funcionando normal.
- El panel de métricas no está indexado; no enlaces el token en páginas públicas.
- Las métricas son de clics, no de conversaciones cerradas; para medir ventas, usar el estado del CRM en `ventas/`.
