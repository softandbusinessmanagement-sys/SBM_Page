# Identidades visuales de las plantillas inmobiliarias

Tokens extraídos de las implementaciones en `demos/inmobiliario/plantillas/assets/`. Las paletas y combinaciones tipográficas son inspiraciones de patrones de diseño; el código, los textos, las ilustraciones y las marcas son propios de SBM TECH.

## 1. Verde Corporativo — `verde.css`

Inspiración de patrones: Ancosur (verde corporativo, header píldora, hero slider con tarjeta de vidrio).

```css
:root {
  --green: #00a74f;
  --green-dark: #008f43;
  --green-950: #061c13;
  --green-900: #0b2f1f;
  --green-800: #103c28;
  --green-050: #f4fbf6;
  --mint: #7df0b1;       /* acento sobre fondos oscuros */
  --ink: #17172f;
  --muted: rgba(23, 23, 47, .64);
  --soft: #f7faf8;
  --line: #e2ece5;
  --font: "Manrope", system-ui, sans-serif;
  --shadow: 0 24px 60px rgba(6, 28, 19, .16);
}
```

- **Radios:** píldoras (999px) en header, botones y controles del slider; tarjetas 22px; tarjeta de vidrio 16px.
- **Header:** fijo, `backdrop-filter: blur(16px)`, fondo `rgba(7, 39, 26, .86)`, borde `rgba(125, 240, 177, .18)`.
- **Hero:** diapositivas de mínimo `clamp(690px, 92vh, 860px)`; degradado `90deg` de `rgba(4,19,13,.9)` a transparente + degradado inferior; controles centrados abajo (flechas circulares + dots con activo alargado `#2be38c`).
- **Tarjeta de vidrio:** `rgba(9, 34, 23, .58)`, borde blanco al 18 %, blur 10px; metadatos con etiqueta en mayúsculas al 55 % de opacidad y valor 13.5px.
- **Secciones:** proyectos en `#f7faf8`; cifras en degradado verde oscuro con halo radial; pilares en blanco; cita en `#eef8f1`; contacto en tarjeta verde oscuro con halo verde.
- **Botones:** degradado `#0bb75c → #008f43`, texto blanco, sombra verde; variante fantasma con borde blanco 45 %.
- **Tipografía:** Manrope 400–800; H1 hero 20–28px peso 500 (el título de marca es el gran protagonista); H2 secciones `clamp(30px, 4.2vw, 50px)` peso 500.
- **Rejillas:** 3 columnas en proyectos y contacto; 4 en cifras y pilares; colapsan a 2 y 1.
- **Detalle:** iconografía Font Awesome; logo casa + hoja menta; botón flotante «Hablemos».

## 2. Lotes del Valle — `valle.css`

Inspiración de patrones: GyV Inmobiliaria (azul intenso, verde/lima, buscador, ticker, comparador, quiz).

```css
:root {
  --navy: #023f99;
  --navy-2: #0a57c4;
  --navy-dark: #041a44;
  --green: #33b933;
  --lime: #8bd13f;
  --ink: #151b28;
  --muted: #5f6675;
  --line: #e1e9f5;
  --soft: #f3f8ff;
  --cream: #effbef;
  --font: "Poppins", system-ui, sans-serif;
}
```

- **Radios:** botones y campos 8px; tarjetas 16px; buscador 16px; quiz 20px.
- **Header:** sticky blanco, sombra azulada suave; logo techo verde/azul/lima; botón lima.
- **Hero:** degradado `95deg` azul noche a transparente sobre `casa-dia.svg`; H1 `clamp(38px, 5.8vw, 72px)`, peso 800, mayúsculas, palabra clave en `--lime`; buscador en tarjeta `linear-gradient(135deg, #023f99, #0b5fd2)` con 4 columnas (presupuesto, tipo, distrito, botón).
- **Ticker:** dos listas duplicadas, animación `translateX(0 → -50%)` de 32s; pausa en hover.
- **Botones:** `linear-gradient(135deg, var(--lime), var(--green))` con texto `#06240d`; variante azul para «Ver proyecto»; fantasma con borde blanco.
- **Confianza:** 3 tarjetas blancas con estrellas `#f5b301`, avatar de iniciales en degradado azul, métricas grandes en azul con acento verde.
- **Proyectos:** 4 columnas; tarjeta con imagen 16/11, etiqueta tipo pill (azul, verde o lima), ubicación con pin verde, precio separado por línea punteada.
- **Comparador:** dos tarjetas, la negativa `#1b2330` con iconos `#ff9d7a`; la positiva degradado azul con iconos lima y sombra azul.
- **Quiz:** sección azul con halo verde; tarjeta blanca; sliders con `accent-color: var(--green)`; opciones tipo pastilla con input radio oculto y estado seleccionado azul; resultado en caja `--soft`.
- **Footer:** `#041a44` con títulos en lima; botón flotante circular azul.
- **Tipografía:** Poppins 400–800.

## 3. Residencial Violeta — `violeta.css`

Inspiración de patrones: Inmobiliaria Beatriz Campos (morado/magenta, serif editorial, hero con tarjeta de precio).

```css
:root {
  --plum: #2a0b47;
  --plum-deep: #1e0735;
  --magenta: #e0267f;
  --violet: #8b3fd9;
  --lav: #f7f4fb;
  --line: #ebe2f4;
  --ink: #2e1b49;
  --muted: #73658c;
  --green: #22b95b;
  --green-wa: #25d366;
  --font: "Outfit", system-ui, sans-serif;
  --serif: "Playfair Display", Georgia, serif;
  --grad: linear-gradient(135deg, #e0267f, #8b3fd9);
}
```

- **Radios:** píldoras en header y botones; tarjetas 28px (medios 22px); tarjeta de precio 28px.
- **Header:** fijo a 16px del borde, blanco, sombra morada `0 16px 44px rgba(30,7,53,.2)`, padding `9px 10px 9px 22px`; enlace activo magenta con subrayado.
- **Hero:** mínimo `min(920px, 100vh)`, `padding: 150px 0 130px`, degradado `90deg` morado oscuro a transparente sobre `casa-atardecer.svg`; aros decorativos; H1 serif `clamp(42px, 6vw, 76px)` con texto clave en degradado `#ff77b9 → #e0267f → #a06cff`; pills translúcidas con iconos rosas; tarjeta blanca 390px.
- **Tarjeta de precio:** precio en Playfair 44–58px con degradado magenta-violeta; chip verde «Sin intereses»; fila de proyecto con icono cuadrado degradado; botón verde WhatsApp ancho completo.
- **Barra de datos:** absoluta al pie del hero, fondo `rgba(22,5,40,.58)` + blur, 4 métricas con icono rosa y número serif.
- **Secciones:** proyectos en `--lav`; «por qué elegirnos» blanco; pasos en `--lav`; galería blanca; testimonio en degradado `#2a0b47 → #7e34b8`; ubicación en `--lav`; CTA final en caja degradada magenta-violeta.
- **Botones:** degradado magenta-violeta (píldora), verde WhatsApp, contorno blanco; en la caja CTA el botón principal es blanco con texto morado.
- **Redes flotantes:** barra vertical blanca a la derecha en escritorio (WhatsApp verde, Facebook azul, YouTube rojo, correo degradado); en móvil se reemplaza por botón circular de WhatsApp abajo.
- **Tipografía:** Playfair Display 600–800 para titulares y números; Outfit 300–600 para interfaz y cuerpo.

## Fotografía referencial y datos realistas

- **Fotos compartidas:** `demos/inmobiliario/assets/fotos/` (Unsplash, Pexels y una imagen generada). Desde HTML: `../assets/fotos/archivo.webp`; desde CSS: `../../assets/fotos/archivo.webp`. Créditos en `docs/creditos-fotos-inmobiliario.md`.
- **Asignación por plantilla:**
  - Verde Corporativo: hero `edificio-noche.webp`, `lotes-valle.webp`, `torre-dia.webp`; tarjetas `torre-dia.webp`, `lotes-valle.webp`, `edificio-dia.webp`.
  - Lotes del Valle: hero `casa-dia.webp`; tarjetas `lotes-valle.webp`, `casa-dia.webp`, `torre-dia.webp`, `lotes-aereo.webp`.
  - Residencial Violeta: hero `casa-atardecer.webp`; tarjetas `lotes-valle.webp`, `lotes-aereo.webp`, `casa-dia.webp`; galería `lotes-aereo.webp`, `lotes-valle.webp`, `edificio-dia.webp`.
  - Recorrido inmersivo: `sala-comedor.webp`, `cocina.webp`, `dormitorio.webp`, `bano.webp`, `lote-frente.webp`, `via-principal.webp` (etiquetadas «Imagen referencial»).
- **Datos realistas:** distancias y áreas coherentes (lote 90–150 m², dpto. 68 m², ambientes 5.20 × 4.10 m, etc.), precios de mercado referenciales en soles con IGV, formas de pago reales (contado, financiamiento directo, crédito hipotecario), acabados concretos (piso laminado, porcelanato, muebles altos y bajos, vidrio templado) y servicios del lote (agua, luz, desagüe, vías, título). Mantener la nota de que son datos de ejemplo.
- **Etiquetas obligatorias:** «Imagen referencial» en el recorrido, «Fotografías referenciales» en el pie de las plantillas/galería y «no corresponde a una propiedad real» donde se muestre la foto.

## Tabla rápida de decisión

| Si el cliente… | Recomendar |
|---|---|
| Vende departamentos en preventa y quiere transmitir solidez institucional | Verde Corporativo |
| Vende lotes o casas y necesita filtrar leads por presupuesto y financiamiento | Lotes del Valle |
| Tiene un proyecto residencial premium o quiere una imagen más aspiracional | Residencial Violeta |

## Errores a evitar

- Mezclar el header píldora de una plantilla con los tokens de otra sin recalcular contrastes.
- Cambiar el número de WhatsApp de SBM sin actualizar también el footer y los botones flotantes.
- Dejar testimonios, cifras o direcciones reales de las webs de referencia: siempre usar datos ficticios rotulados.
- Presentar fotos de banco o generadas como si fueran del proyecto real: usar siempre la etiqueta «imagen referencial» y actualizar los créditos.
- Usar `style="width:..."` innecesario o manejadores en línea: la CSP bloquea scripts y eventos inline.
- Olvidar `prefers-reduced-motion`: la marquesina, el slider y las animaciones de aparición deben desactivarse.
