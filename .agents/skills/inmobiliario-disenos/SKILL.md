---
name: inmobiliario-disenos
description: >-
  Guía de diseño y desarrollo para landings inmobiliarias de SBM TECH: tres
  estilos originales (Verde Corporativo, Lotes del Valle y Residencial Violeta)
  inspirados en patrones visuales de webs del rubro (Ancosur, GyV Inmobiliaria y
  Beatriz Campos) sin copiar código, textos, fotos ni marcas. Úsala cuando se
  pida crear o adaptar una landing para inmobiliaria, venta de lotes, casas o
  departamentos, replicar el estilo de esas referencias, elegir paleta y
  tipografía para el rubro inmobiliario, o mantener las plantillas existentes en
  `demos/inmobiliario/plantillas/`.
metadata:
  version: 1.0
  updated: 2026-12-28
  owner: SBM TECH E.I.R.L.
---

# Diseños inmobiliarios SBM TECH

Tres plantillas originales de landing para el rubro inmobiliario, hechas con HTML, CSS y JavaScript vanilla (sin build, sin dependencias npm, CSP estricta) y conectadas a WhatsApp para recibir consultas. Sirven como punto de partida comercial para inmobiliarias y proyectos de lotes en Huancayo y el Perú.

## Reglas de originalidad (obligatorias)

Las referencias se usan solo para estudiar **patrones de diseño**: jerarquía, distribución, paleta, tipografía, tipo de secciones y tono visual.

- **No** copiar HTML, CSS, JavaScript, imágenes, textos, testimonios, precios reales, logos ni nombres de las webs de referencia.
- **Sí** crear marca ficticia, textos propios, ilustraciones SVG propias o fotografías con licencia (banco de imágenes o del cliente) y testimonios/cifras rotulados como ejemplos.
- Las fotos de banco se usan como **imágenes referenciales** y se acreditan en `docs/creditos-fotos-inmobiliario.md`; nunca se presentan como propiedades reales del proyecto.
- Las plantillas son demos: el pie debe decir «Diseño demo» / «Vista previa de diseño» y enlazar a SBM TECH.
- No publicar tarifas de SBM TECH dentro de la demo. El CTA comercial va por WhatsApp al 973 012 326 o a `https://www.sbmtech.pe`.
- Si se adapta para un cliente real: reemplazar marca, textos, precios, teléfonos y fotos; retirar la etiqueta de demo solo cuando el cliente lo apruebe.

## Las tres identidades

Detalle completo de tokens en [`references/identidades.md`](references/identidades.md).

| Plantilla | Archivo | Sensación | Paleta base | Tipografía | Referencia de patrones |
|---|---|---|---|---|---|
| Verde Corporativo | `verde-corporativo.html` | Sobria, institucional, confiable | `#00a74f`, `#0b2f1f`, `#7df0b1`, tinta `#17172f`, fondo `#f7faf8` | Manrope | Ancosur |
| Lotes del Valle | `lotes-valle.html` | Comercial, directa, enfocada en conversión | `#023f99`, `#33b933`, `#8bd13f`, tinta `#151b28`, fondo `#f3f8ff` | Poppins | GyV Inmobiliaria |
| Residencial Violeta | `residencial-violeta.html` | Editorial, aspiracional, premium | `#2a0b47`, `#e0267f`, `#8b3fd9`, verde `#15803d`, fondo `#f7f4fb` | Playfair Display + Outfit | Beatriz Campos |

## Estructura de secciones por estilo

### Verde Corporativo (Ancosur)
1. Header píldora flotante translúcido verde oscuro; logo + iniciales; menú en mayúsculas; botón WhatsApp con número.
2. Hero carrusel de 3 proyectos (edificio de noche, lotes de día, torre de día) con degradado oscuro, título del proyecto y **tarjeta de datos en vidrio** (ubicación, metraje, precio, CTA).
3. Cinta de promociones verde oscuro con enlace.
4. Proyectos: título centrado + 3 tarjetas con imagen, badge, marca, ubicación, specs con iconos y precio «Desde».
5. Cifras de la empresa en bloque verde degradado (4 métricas + nota de ejemplo).
6. Pilares de respaldo (4 iconos en tarjetas).
7. Cita/testimonio sobre fondo verde muy claro.
8. Contacto en dos columnas: tarjeta verde oscuro con formulario + FAQ con `<details>` a la derecha.
9. Footer oscuro de 4 columnas + botón flotante de WhatsApp.

### Lotes del Valle (GyV)
1. Header blanco sticky; logo techo+colores; menú; botón verde lima «Agendar visita».
2. Hero azul con imagen de casa al atardecer, titular gigante en mayúsculas con palabra en lima, dos CTA (familia / invertir) y **buscador** (presupuesto, tipo, distrito) en tarjeta azul.
3. Cinta animada tipo marquesina con beneficios (Techo Propio, obra concluida, financiamiento directo…); pausa al pasar el mouse y se detiene con `prefers-reduced-motion`.
4. Confianza: 3 testimonios con estrellas, avatar de iniciales y métricas grandes.
5. Proyectos: 4 tarjetas filtrables por presupuesto, tipo y distrito (filtro en vivo con `<select>`); estado vacío con enlace a WhatsApp.
6. Comparador de dos columnas: «Lo que otros venden» (oscuro) vs. «Lo que entrega Lotes del Valle» (azul degradado).
7. Evaluación de financiamiento: bloque azul con **quiz de 4 pasos** (ingreso con slider, propiedad previa, ahorro, tipo de inmueble) que arma un resumen y un enlace de WhatsApp. Dejar claro que es orientación referencial.
8. Contacto: formulario en tarjeta blanca + tarjeta azul de datos + banda de promoción verde claro.
9. Footer azul noche + botón flotante circular de WhatsApp.

### Residencial Violeta (Beatriz Campos)
1. Header blanco flotante tipo píldora con sombra; logo; menú con enlace activo en magenta; botón WhatsApp circular; botón «Ingresar» degradado (enlace al panel de la demo).
2. Hero al atardecer con degradado morado, titular serif en dos líneas con cifra clave en degradado magenta-violeta, párrafo, **pills de características**, dos CTA y **tarjeta blanca de precio** a la derecha (precio grande en degradado, chip verde, proyecto, botón verde de visita).
3. Barra de datos translúcida al pie del hero (4 métricas con iconos).
4. Proyectos sobre fondo lavanda: encabezado con pill + 3 tarjetas con imagen enmarcada, estado «Disponible», ubicación, pills de servicios, CTA degradado y botón circular.
5. «Por qué elegirnos»: 4 tarjetas centradas con icono circular degradado.
6. Pasos de compra: 4 tarjetas numeradas con círculo degradado.
7. Galería de avances: 3 figuras con leyenda e icono.
8. Testimonio en banda degradada morada con estrellas doradas y pill de métrica.
9. Ubicación: 2 tarjetas de oficinas + horario.
10. CTA final en caja degradada magenta-violeta con beneficios y formulario blanco.
11. Footer morado profundo; barra lateral fija de redes en escritorio y botón WhatsApp flotante en móvil.

## Cómo crear una variante o una nueva plantilla

1. **Elige la identidad** de la tabla y copia su HTML + CSS como base (no mezcles tokens de varias sin definir una paleta coherente).
2. **Define tokens** en `:root` (colores, tipografía, radios, sombras). Mantén contraste AA en textos y botones.
3. **Reutiliza `assets/plantillas.js`** agregando atributos `data-*` (`data-slider`, `data-wa-form`, `data-filter-form`, `data-quiz`, `data-nav-toggle`, `.reveal`). Todo comportamiento nuevo va en JS externo con `addEventListener`; **nunca** `onclick` ni `<script>` en línea (CSP sin `unsafe-inline` en scripts).
4. **Imágenes:** usa las fotografías referenciales de `demos/inmobiliario/assets/fotos/` (`edificio-noche.webp`, `torre-dia.webp`, `edificio-dia.webp`, `lotes-valle.webp`, `casa-dia.webp`, `casa-atardecer.webp`, `lotes-aereo.webp`, `sala-comedor.webp`, `cocina.webp`, `dormitorio.webp`, `bano.webp`, `lote-frente.webp`, `via-principal.webp`) desde las plantillas con `../assets/fotos/...` y desde el CSS con `../../assets/fotos/...`. Para un cliente real se reemplazan por fotos propias. No descargues fotos de las webs de referencia; si usas nuevas fotos de banco, actualiza `docs/creditos-fotos-inmobiliario.md` y la etiqueta «imagen referencial».
5. **Formularios:** `<form data-wa-form data-wa-number="51..." data-wa-prefix="...">` con campos `name` y `data-label`; el JS arma el mensaje y abre `wa.me`. No hay backend en las plantillas.
6. **Accesibilidad:** `lang="es"`, skip link, `main` con id, un solo `h1`, `alt` en imágenes, `aria-label` en botones icónicos, foco visible, `prefers-reduced-motion`.
7. **SEO de la página:** título único, meta description única, canonical absoluta con `https://www.sbmtech.pe/...`, Open Graph, favicon; si es página pública, agrégala a `scripts/check-quality.mjs` y `sitemap.xml`.
8. **Versifica CSS/JS** con `?v=AAAAMMDDx` al modificarlos.
9. **Verifica:** `npm run verify` (tests estáticos de CSP/HTML + enlaces + SEO) y revisa en navegador local con `python3 -m http.server 8000`; prueba menú móvil, slider, filtros, quiz y formulario.

## Archivos clave

- `demos/inmobiliario/plantillas/index.html` — galería comparativa de los tres diseños (capturas en `assets/preview-*.webp`).
- `demos/inmobiliario/plantillas/verde-corporativo.html` + `assets/verde.css`.
- `demos/inmobiliario/plantillas/lotes-valle.html` + `assets/valle.css`.
- `demos/inmobiliario/plantillas/residencial-violeta.html` + `assets/violeta.css`.
- `demos/inmobiliario/plantillas/assets/plantillas.js` — interacciones compartidas.
- `demos/inmobiliario/plantillas/assets/plantillas.css` — estilos de la galería.
- `demos/inmobiliario/plantillas/assets/preview-*.webp` — capturas de portada de cada plantilla para la galería.
- `demos/inmobiliario/assets/fotos/*.webp` — 13 fotografías referenciales compartidas (proyectos, entorno e interiores del recorrido).
- `demos/inmobiliario/` — sistema inmobiliario demo (plano, recorrido 360 con fotos referenciales, simulador, panel de ventas) al que las plantillas pueden enlazar.
- `docs/sistema-inmobiliario.md` — documentación del sistema y de las plantillas.
- `docs/creditos-fotos-inmobiliario.md` — origen, licencia y uso de cada fotografía referencial.

## Conexión con el sistema inmobiliario

Las plantillas son la cara pública estática. Para una demo más completa se enlazan a `../index.html` (portal con plano y recorrido 360) y `../index.html?panel=1` (panel de ventas). En un proyecto real, los botones «Ver proyecto» y «Consultar» pueden apuntar a la ficha del proyecto en el sistema o directamente a WhatsApp según el alcance contratado.
