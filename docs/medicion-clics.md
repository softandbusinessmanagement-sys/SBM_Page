# Medidor de visitas y clics · SBM TECH

## Qué mide

Cuenta los clics reales que abren WhatsApp desde las páginas de SBM TECH (enlaces `wa.me` y ventanas `window.open` de los formularios) y las páginas vistas, únicamente si la persona aceptó las cookies de medición. No guarda datos personales: registra el tipo de evento (`whatsapp`, `pageview`, etc.), el nombre de la demo/página (`data-medidor` del `<body>` o la ruta) y, para páginas vistas, un identificador anónimo aleatorio que permite estimar visitantes únicos por día con HyperLogLog.

Sistema de consentimiento:
- `assets/js/cookies.js` muestra el aviso de cookies, guarda `sbm_consent` (necesaria, 6 meses) y crea `sbm_visitor` (anónima, 6 meses) solo si se acepta. También inserta el enlace «Preferencias de cookies» en los pies de página.
- `assets/js/medidor.js` no envía ningún evento si no hay consentimiento.
- `assets/css/cookies.css` contiene los estilos del aviso.
- La política está en `cookies.html` y el resumen en `privacidad.html`.

Archivos:
- `assets/js/medidor.js`: se carga en la landing, servicios, anuncios, pago y en todas las demos. Escucha clics en enlaces de WhatsApp y envuelve `window.open` para contar los formularios que abren WhatsApp.
- `api/track.js`: función serverless `/api/track` (rewrite en `vercel.json`).
  - `POST /api/track` `{ "event": "whatsapp", "source": "xians-hotel" }` → suma 1 en Upstash Redis. Para páginas vistas se envía `{ "event": "pageview", "source": "inicio", "visitor": "id-anonimo" }` y se registra también el visitante único diario. Si Upstash no está configurado responde `202` y no interrumpe la navegación.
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
2. Verás una tabla con los eventos por demo, por ejemplo `pageview:inicio`, `whatsapp:xians-hotel`, `whatsapp:finca-madero`, y otra con eventos y visitantes únicos por día.
3. Para integrarlo a un panel propio: `https://www.sbmtech.pe/api/track?stats=1&format=json&token=TU_ANALYTICS_TOKEN`.

Claves en Redis:
- `sbm:track:total` (hash `evento:demo → total`).
- `sbm:track:day:AAAA-MM-DD` (hash diario, expira a los 60 días).
- `sbm:track:visitors:AAAA-MM-DD` (HyperLogLog de visitantes únicos, expira a los 60 días).

## Cómo agregar el medidor a una página nueva

1. Añade `data-medidor="nombre-corto"` al `<body>`.
2. Carga `assets/css/cookies.css`, `assets/js/cookies.js` (antes de `medidor.js`) y `assets/js/medidor.js`.
3. Listo: las visitas y clics de esa página aparecerán en el panel con el nombre indicado solo cuando la persona acepte las cookies.

## Vistas previas sociales

Las imágenes 1200×630 para compartir por WhatsApp/Facebook están en `assets/images/og/*.jpg` (capturas reales de cada página) y se enlazan con `og:image` y `twitter:image`. Al añadir una página nueva, captura su portada a 1200×630, guárdala en esa carpeta y agrega las etiquetas OG/Twitter correspondientes.

## Notas

- Si el visitante bloquea scripts, rechaza las cookies o el endpoint falla, la navegación a WhatsApp sigue funcionando normal y no se envía medición.
- El panel de métricas no está indexado; no enlaces el token en páginas públicas.
- Las métricas son de visitas y clics, no de conversaciones cerradas; para medir ventas, usar el estado del CRM en `ventas/`.
