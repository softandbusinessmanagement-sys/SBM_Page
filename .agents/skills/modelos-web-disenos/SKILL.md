---
name: modelos-web-disenos
description: >-
  Guía para replicar patrones de diseño de webs modelo del rubro hospedaje,
  turismo y eventos con diseños originales de SBM TECH: Wayra Lodge (inspirado en
  Tuki Llajta Lodge), Villa Encanto (Salón Las Camelias), Hotel Qantu (Hotel
  Andesmar) y Hotel Samay Booking (Llamita Hoteles), más los enlaces a las
  plantillas inmobiliarias. Incluye la biblioteca de prompts de UI/UX Pro Max
  copiada como referencia (MIT). Úsala cuando se pida crear o adaptar una landing
  para hoteles, cabañas, lodges, salones de eventos, casas de campo o una página
  de reservas, o para aplicar los prompts de estilo de UI/UX Pro Max.
metadata:
  version: 1.0
  updated: 2026-12-28
  owner: SBM TECH E.I.R.L.
  prompts_source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT)
---

# Modelos web de hospedaje, turismo y eventos

Cuatro plantillas originales de una sola página para negocios de hospedaje y eventos, más las tres plantillas inmobiliarias existentes (ver skill `inmobiliario-disenos`). Todas son HTML, CSS y JavaScript vanilla, sin build, con CSP estricta, formularios que abren WhatsApp, fotos referenciales y etiquetas de demostración.

## Biblioteca de prompts UI/UX Pro Max

El archivo [`references/prompts-ui-ux-pro-max.csv`](references/prompts-ui-ux-pro-max.csv) es una copia de los prompts de estilo de `nextlevelbuilder/ui-ux-pro-max-skill` (MIT, © Next Level Builder). Contiene 23 estilos con prompt listo para copiar, palabras clave CSS, checklist de implementación y variables de sistema de diseño.

Cómo usarlos sin romper la identidad del proyecto:
1. Elige el estilo que corresponde al negocio (ver tabla siguiente).
2. Copia el prompt y adáptalo con el tipo de producto, audiencia, paleta y restricciones reales (por ejemplo: «landing para lodge andino, fotos referenciales, reserva por WhatsApp, sin formularios con backend»).
3. Aplica las variables y checklist del CSV, pero prioriza **accesibilidad, rendimiento y coherencia con la marca** por encima de efectos decorativos.
4. No copies el HTML/CSS de las webs modelo; los prompts son una guía de sistema de diseño.

## Plantillas y estilos

| Plantilla | Archivo | Negocio | Referencia de patrones | Prompt UI/UX de base | Paleta | Tipografía |
|---|---|---|---|---|---|---|
| Wayra Lodge | `demos/rubros/plantillas/lodge-wayra.html` | Lodge/cabañas | Tuki Llajta Lodge | Minimalismo & Swiss + Accesible & Ethical | oliva `#384227`, crema `#f6f1e7`, durazno `#e9c9a8` | PT Serif + Montserrat |
| Villa Encanto | `demos/rubros/plantillas/salon-villa-encanto.html` | Salón de recepciones | Salón Las Camelias | Dark Mode + Minimalismo editorial | negro `#1c1a17`, crema `#fefcf9`, dorado `#c5a880` | Cormorant Garamond + Montserrat |
| Hotel Qantu | `demos/rubros/plantillas/hotel-qantu.html` | Hotel y convenciones | Hotel Andesmar | Minimalismo & Swiss + Bento Grids | blanco, malva `#965584`, dorado `#c7a263`, verde `#2c6e5e` | Poppins |
| Hotel Samay Booking | `demos/rubros/plantillas/hotel-samay-booking.html` | Hotel con reservas | Llamita Hoteles | Flat Design + Soft UI Evolution | marrón `#956022`, crema `#f6f0e6`, tinta `#28221b` | Manrope + Space Grotesk |

Detalle de secciones, tokens y decisiones en [`references/hospedaje-eventos.md`](references/hospedaje-eventos.md). La galería comparativa está en `demos/rubros/plantillas/index.html`.

## Reglas de originalidad y honestidad

- Replicar **patrones**: jerarquía, composición, tipografía, paleta, tipos de sección y flujo de reserva. No copiar textos, fotos, logos, código ni nombres reales.
- Usar marcas ficticias y datos de ejemplo; indicar «Diseño demo» en el pie y enlazar a SBM TECH.
- Fotos: banco Pexels/Unsplash documentado en `docs/creditos-fotos-plantillas-hospedaje.md`. Etiquetar siempre «foto referencial» y no presentar imágenes generadas o de banco como propiedades reales.
- Formularios: `<form data-wa-form data-wa-number="51..." data-wa-prefix="...">`; el JS compartido arma el mensaje y abre WhatsApp. No hay backend.
- En la plantilla de reservas, `assets/samay.js` toma fechas y huéspedes y actualiza los enlaces «Seleccionar fechas» a WhatsApp.
- Prohibido `<script>` en línea, `onclick` u otros manejadores inline; todo va en `assets/plantillas.js`, `assets/samay.js` o CSS externo.
- Mantener `lang="es"`, skip link, un solo `h1`, `alt` en imágenes, foco visible, contraste y `prefers-reduced-motion`.
- Si se agrega una página pública, registrarla en `sitemap.xml` y `scripts/check-quality.mjs`, y ejecutar `npm run verify`.

## Estructura de las cuatro plantillas

### Wayra Lodge (Tuki Llajta)
Header transparente sobre hero a pantalla completa, titular serif gigante con cursiva, barra de reserva directa en tarjeta crema, introducción editorial con collage de fotos y estadísticas, bloque verde oliva con cifra gigante «3383 m s. n. m.» y lista numerada, tres cabañas con precio y CTA, experiencias con foto lateral, cita, formulario y footer.

### Villa Encanto (Las Camelias)
Hero oscuro centrado con salón decorado y marco interior, bienvenida centrada en serif mayúsculas, tres espacios alternando imagen con marco dorado y texto, tipos de evento en banda negra, servicios incluidos, galería editorial, testimonio, FAQ con `<details>`, formulario en tarjeta oscura con borde dorado y footer.

### Hotel Qantu (Andesmar)
Barra superior oscura, header blanco sticky, hero con habitación de fondo y barra de búsqueda blanca flotante, mosaico de cuatro accesos fotográficos, sección de experiencia con imagen y tarjeta de «mejor tarifa», habitaciones en tarjetas, servicios en grid de 6, banda de piscina con imagen de fondo, eventos, promociones y formulario.

### Hotel Samay Booking (Llamita)
Barra superior con volver/iniciar sesión, marca centrada, tira de cinco fotos, stepper de 4 pasos, buscador de disponibilidad de 5 campos, aviso verde de mejor tarifa, tarjetas horizontales de habitación con foto, descripción, comodidades en pills, precio y botón que actualiza el mensaje de WhatsApp, servicios extra, contacto y aviso flotante.

## Archivos clave

- `demos/rubros/plantillas/index.html` + `assets/plantillas.css` — galería de los 4 diseños y capturas `assets/preview-*.webp`.
- `demos/rubros/plantillas/{lodge-wayra,salon-villa-encanto,hotel-qantu,hotel-samay-booking}.html`.
- `demos/rubros/plantillas/assets/{lodge,salon,qantu,samay}.css`.
- `demos/rubros/plantillas/assets/plantillas.js` — menú móvil, formularios WhatsApp, reveal.
- `demos/rubros/plantillas/assets/samay.js` — buscador de fechas de la página de reservas.
- `demos/rubros/plantillas/assets/fotos/*.webp` — fotos referenciales Pexels.
- `docs/creditos-fotos-plantillas-hospedaje.md` — créditos de fotos.
- `docs/sistema-inmobiliario.md`, `docs/creditos-fotos-inmobiliario.md` — vertical inmobiliario y sus plantillas.
