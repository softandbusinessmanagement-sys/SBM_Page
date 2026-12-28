# Análisis de modelos y decisiones de diseño · hospedaje y eventos

Referencias revisadas el 28/12/2026 solo para estudiar patrones visuales. Las marcas, textos, fotos y datos de las plantillas son propios o de banco con licencia.

## 1. Tuki Llajta Lodge → Wayra Lodge

- **Referencia:** https://www.tukillajta.com/
- **Patrones observados:** fotografía de paisaje a pantalla completa con degradado, header transparente, titular serif enorme en dos líneas con cursiva, barra de reserva directa en tarjeta crema, mucho aire, sección editorial con collage de fotos a la derecha, bloque oscuro con número gigante y lista numerada, footer sobrio.
- **Tokens:** oliva `#384227`, crema `#f6f1e7`, durazno `#e9c9a8`, tinta `#2b2620`; PT Serif + Montserrat.
- **Adaptación:** marca ficticia Wayra Lodge; fotos Pexels de montaña/cabañas; barra de fechas que abre WhatsApp; secciones de cabañas con tarifas de ejemplo y experiencias.
- **Prompt UI/UX Pro Max de apoyo:** #1 Minimalismo & Swiss (retícula, aire, jerarquía) + #8 Accessible & Ethical (contraste, foco, movimiento reducido).

## 2. Salón Las Camelias → Villa Encanto

- **Referencia:** https://salonlascamelias.com/
- **Patrones observados:** hero oscuro con salón decorado y título serif blanco en mayúsculas espaciadas, header transparente con logo a la izquierda, bienvenida centrada con mucho espacio en blanco, secciones de espacios alternando imagen y texto con marcos dorados, servicios y galería, tono premium.
- **Tokens:** negro `#1c1a17`, crema `#fefcf9`, dorado `#c5a880`, champagne `#e5d2b8`, texto apagado `#766e63`; Cormorant Garamond + Montserrat.
- **Adaptación:** marca Villa Encanto; fotos Pexels de salones y mesas; tres espacios (Patio de Gala, Salón Las Camelias, Terraza Mirador) con capacidades de ejemplo; formulario de cotización a WhatsApp.
- **Prompt de apoyo:** #7 Dark Mode (contraste y acentos dorados) + #1 Minimalismo (composición editorial).

## 3. Hotel Andesmar → Hotel Qantu & Convention Center

- **Referencia:** https://www.andesmarhotel.com/
- **Patrones observados:** barra superior, header blanco con logo y menú, hero fotográfico con barra de búsqueda blanca superpuesta, botón principal malva, bloque de 4 accesos fotográficos (Habitaciones, Servicios, Promociones, Ubicación), sección de experiencia con imagen a la izquierda y texto grande, promociones en tarjetas.
- **Tokens:** malva `#965584`, dorado `#c7a263`, verde `#2c6e5e`, blanco y gris azulado `#f8fafc`; Poppins.
- **Adaptación:** Hotel Qantu en Chupaca; barra de búsqueda que abre WhatsApp; mosaico de 4 fotos; habitaciones con tarifas de ejemplo; piscina y eventos; promociones etiquetadas como ejemplos.
- **Prompt de apoyo:** #1 Minimalismo & Swiss + #20 Bento Grids (mosaico de accesos y servicios).

## 4. Llamita Hoteles → Hotel Samay Booking

- **Referencia:** https://www.llamitahoteles.com/es/lp.html
- **Patrones observados:** página tipo motor de reservas: barra superior con enlaces, logo centrado, tira de fotos horizontal, stepper de 4 pasos, buscador de disponibilidad en tarjeta blanca, aviso verde de mejor tarifa, lista de habitaciones en tarjetas horizontales con foto grande, comodidades en pills y botón marrón «Seleccionar fechas», widget de ayuda flotante.
- **Tokens:** marrón `#956022`, marrón claro/gold `#c98e4f`, crema `#f6f0e6`, tinta `#28221b`; Manrope + Space Grotesk.
- **Adaptación:** Hotel Samay; pasos de reserva; buscador que actualiza los enlaces de WhatsApp con fechas y huéspedes; 4 habitaciones con tarifas de ejemplo; aviso flotante de ayuda; sin pasarela de pago real.
- **Prompt de apoyo:** #12 Flat Design (claridad, botones sólidos) + #19 Soft UI Evolution (sombras suaves y radios).

## Errores a evitar

- Presentar las fotos de banco como fotos reales del hotel o salón.
- Mostrar precios o promociones sin la etiqueta de ejemplo.
- Usar botones decorativos que no llevan a nada: cada CTA debe abrir WhatsApp o una sección.
- Romper la CSP con scripts inline o manejadores `onclick`.
- Olvidar el enlace móvil del menú o dejar el stepper sin desplazamiento horizontal en pantallas pequeñas.
