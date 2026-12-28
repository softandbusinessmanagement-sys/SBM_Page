# Sistema inmobiliario SBM TECH · demo interactiva

**Demo pública:** https://www.sbmtech.pe/demos/inmobiliario/
**Código:** `demos/inmobiliario/` · **Pruebas:** `demos/inmobiliario/tests/inmobiliaria.test.cjs`
**Versión:** demo 1.0 + adelanto del módulo de ventas · 26/12/2026 · SBM TECH, Huancayo.

> Demostración funcional hecha en HTML/CSS/JavaScript (sin servidor) con datos de ejemplo guardados en `localStorage`. Sirve para validar el producto con una inmobiliaria antes de construir el backend Laravel/MySQL descrito en la propuesta.

## 1. Qué se puede probar en la demo

### Portal público (`#/web`)
- **Dos proyectos:** *Valle Verde · Hualhuas* (22 lotes en manzanas A, B y C) y *Residencial Los Laureles* (16 departamentos en 4 pisos).
- **Plano interactivo SVG:** colores por estado (Disponible, Separado, Vendido, Bloqueado); filtros por área, precio y manzana/piso; ficha de unidad con área, linderos, frente/fondo, precio y precio por m².
- **Recorrido panorámico (360 simulado):** fotografías referenciales de banco de imágenes (sala-comedor, cocina, dormitorio, baño, frente de lote y vía principal) con panoramas SVG propios como respaldo. Se arrastra para mirar, se cambia de escena con flechas/chips (puntos «ir») y se tocan puntos con **medidas reales de ambiente y muebles**. Las fotos de interiores se muestran amobladas y llevan la etiqueta «Imagen referencial».
- **Acabados y servicios:** la ficha del departamento lista acabados y equipamiento (pisos, cocina, baño, ventanas, instalaciones); la del lote lista servicios y título. La ficha del proyecto muestra la misma información.
- **¿Entra mi mueble?:** el comprador elige el ambiente e ingresa ancho y largo de su mueble; el sistema responde si entra (incluso girado), cuánto sobra o falta, y dibuja el ambiente y el mueble a escala.
- **Simulador de cuotas:** precio, inicial, plazo, TEA (0 = sin interés) y primera fecha. Tabla completa de cuotas con ajuste de la última.
- **Prospecto + WhatsApp:** formulario que registra al interesado (origen Web) y reparte al asesor con menos carga; abre WhatsApp con la unidad y el plan simulado.

### Panel de ventas (`#/panel/inicio`)
- **Inicio:** KPIs de inventario y cobranza, alertas operativas (aprobaciones, separaciones vencidas/por vencer, cuotas vencidas, prospectos por atender), ventas por proyecto/asesor y actividad reciente.
- **Plano de ventas:** elegir unidad y operar según estado: separar, vender, proformar, bloquear/liberar; ver separación vigente, venta, saldo y acciones.
- **Separación con concurrencia:** regla «una unidad = una operación activa». La casilla *Probar concurrencia* simula a otro asesor intentando separar la misma unidad: solo una separación queda registrada y el segundo recibe «Esta unidad acaba de separarse». Si el descuento supera el tope, el asesor crea una solicitud para el gerente (RF-18/RN-04).
- **Ventas:** compradores con DNI y porcentajes de copropiedad que deben sumar 100 %, descuento con control de tope, inicial, forma de pago (contado, financiamiento directo, crédito hipotecario, mixto), contrato cargado. El precio de venta queda fijado. Anulación solo por gerente y con motivo (RN-10).
- **Cobranza:** cuotas que vencen en 7 días, cuotas vencidas con días de atraso y mora referencial, plan de pagos por venta con avance de capital, **registrar pagos** parciales o adelantados (mora → interés → capital), **anular pagos con motivo** (el pago no se borra y el saldo vuelve atrás), **refinanciar** (crea plan nuevo y cierra el anterior).
- **Proformas:** emisión con vigencia, precio, plan y cuotas; impresión / guardado a PDF del navegador.
- **Prospectos:** listado, registro, asignación por jefe/gerente (el asesor solo ve los suyos), seguimiento con próxima acción y nota.
- **Unidades e importar:** inventario filtrable, **importación desde Excel/CSV** (cabecera `codigo; zona; area; precio` + opcionales `frente; fondo; estado`), alta manual y exportación CSV.
- **Editor de plano:** clic en zona libre del plano para dibujar una unidad nueva; edición de código, zona, área, precio, frente/fondo y rectángulo; eliminación solo si está Disponible sin operación activa.
- **Escenas y medidas:** alta de escenas (panorama base, tipo, visibilidad), puntos (medida/mueble/ir) con coordenadas, medidas de ambientes por modelo y linderos del lote.
- **Reportes:** valor disponible/vendido, por cobrar, vencido, días promedio separación→venta, ventas por proyecto y asesor, origen de prospectos, % que llega a separación y exportación CSV (inventario, ventas, cobranza, prospectos).
- **Configuración:** empresa, días de separación, tope de descuento, TEA por defecto, mora referencial, vigencia de proforma, comisión; asesores; matriz de permisos por rol; restablecer demo.
- **Auditoría:** historial de quién hizo qué, cuándo y sobre qué entidad.
- **Roles demo:** Visitante, Asesor, Jefe de ventas, Cobranza, Gerente y Administrador SBM TECH. El select «Ver como» permite comprobar accesos restringidos (p. ej. Asesor en Configuración).

## 2. Reglas y cálculos verificados con pruebas

`core.js` es independiente del DOM y se prueba con `node:test` (15 pruebas):

- **Dinero en centavos enteros** (sin floats) y fechas ISO.
- **Plan S/ 36,000 a 36 meses sin interés** → 36 cuotas de **S/ 1,000.00**; suma de capital exacta.
- **Mismo plan con TEA 12 %** → **35 cuotas de S/ 1,185.19** y última de **S/ 1,185.41** (total S/ 42,667.06; intereses S/ 6,667.06).
- **RN-01:** una unidad no admite dos separaciones activas ni una venta activa.
- **RN-04/RF-18:** descuento mayor al tope genera aprobación del gerente; el gerente puede aprobarlo.
- **RN-07:** porcentajes de copropietarios suman 100 %.
- **Pagos:** parcial + adelantado dejan el saldo de capital correcto; la mora se cobra tras el vencimiento; el pago se aplica a mora, interés y capital; anular devuelve el saldo.
- **RN-08:** refinanciar crea un plan nuevo por el saldo de capital y marca el anterior como Reemplazado.
- **RN-09:** no se marca Entregada con deuda o sin contrato (salvo excepción del gerente, registrada).
- **Permisos por rol y por empresa** (`empresaId` en todos los registros); un asesor de otra empresa no accede a una venta ajena.
- **Filtros de plano, importación CSV/Excel, ¿Entra mi mueble? (directo y girado) y separaciones vencidas.**

## 3. Arquitectura de la demo

| Archivo | Rol |
|---|---|
| `index.html` | Contenedor accesible de la demo (SEO, topbar, main, footer, scripts). |
| `inmobiliario.css` | Estilos responsivos desde 360 px (tema oscuro, plano claro, impresión aparte). |
| `core.js` | Motor puro: dinero, fechas, plan de pagos, mora, pagos, reglas, CSV, permisos. |
| `escenas.js` | Fotografías referenciales del recorrido y panoramas SVG propios de respaldo. |
| `data.js` | Datos de ejemplo: 2 proyectos, 38 unidades, 6 escenas, 3 ventas, 4 separaciones activas/históricas, prospectos, proforma y aprobación pendiente; incluye acabados y servicios realistas de ejemplo. |
| `app.js` | Estado, router por hash, portal público, recorrido, simulador, prospectos, modales, exportaciones. |
| `assets/fotos/` | 13 fotografías referenciales en WebP (edificios, casa, lotes, interiores y vía) compartidas con las plantillas. Créditos en `docs/creditos-fotos-inmobiliario.md`. |
| `panel.js` | Vistas y acciones del panel de ventas. |
| `tests/inmobiliaria.test.cjs` | Pruebas unitarias de reglas (se ejecutan en `npm test`). |

- Persistencia: `localStorage` (`sbm-inmobiliaria-v1` y sesión). Al abrir otra pestaña, los cambios se comparten por el evento `storage`; antes de operar se relee el estado más reciente (simula la transacción con bloqueo de fila).
- Recorrido: visor propio con arrastre, teclado y botones; sin librerías externas; fotografías WebP referenciales (en producción se reemplazan por fotos 360 propias con Pannellum o Photo Sphere Viewer).
- **Honestidad:** las fotos son *referenciales* (banco de imágenes Unsplash/Pexels y una imagen generada) y están rotuladas como tales; no corresponden a una propiedad real. Los datos son ficticios (DNI `0000000x`, nombres demo); precios, tasas y moras son referenciales y deben ser validados por el contador antes de uso real.

## 4. Qué falta para producción (fuera del alcance de esta demo estática)

La demo valida producto y flujos; el sistema real según la propuesta requiere:

1. **Backend PHP/Laravel + MySQL** en VPS con Nginx (o el lenguaje que domine Joseph), con transacciones y bloqueo de fila en la tabla `ventas` para la regla de no doble venta.
2. **Autenticación y autorización en servidor** (roles reales, doble verificación para gerente, contraseñas cifradas, `empresa_id` en todas las tablas, política RLS/consultas filtradas). En la demo los permisos son de interfaz.
3. **APIs públicas seguras**: las rutas de la propuesta (`GET /api/publico/...`, `POST /api/prospectos`, etc.) y que los precios ocultos no salgan del servidor.
4. **Fotos 360 reales** (equipo Insta360/GoPro + trípode + medidor láser), conversión WebP en dos tamaños, carga diferida (< 2 MB/escena, < 3 s en 4G) y medida en sitio firmada por el cliente.
5. **Almacenamiento privado de documentos** (contratos, actas, comprobantes), copias diarias fuera del servidor y prueba mensual de recuperación.
6. **Facturación electrónica / IGV, planillas y contratos** validados por contador y abogado de cada inmobiliaria; firma de contador colegiado cuando corresponda.
7. **Multiempresa real** (v. 3.0), portal del comprador, compra de terrenos y gastos de obra (v. 3.0).

## 5. Cómo probar

1. Entra a https://www.sbmtech.pe/demos/inmobiliario/ (o corre `python3 -m http.server 8000` en la raíz y abre `/demos/inmobiliario/`).
2. Portal: abre *Valle Verde*, toca el **lote A-03**, recórrelo, prueba **¿Entra mi mueble?** en el dpto. **102** de *Los Laureles*, simula cuotas y pide información.
3. Panel: abre *Panel de ventas*; cambia «Ver como» entre Asesor, Cobranza y Gerente.
   - Como **Gerente**: separa A-01 con la casilla de concurrencia; aprueba la solicitud AP-001 en *Separaciones y ventas*; registra un pago en *Cobranza* y anula otro con motivo; prueba *Configuración*.
   - Como **Asesor**: verás bloqueado *Configuración* y solo tus prospectos.
4. Pruebas automáticas: `npm test` (incluye `demos/inmobiliario/tests/inmobiliaria.test.cjs`) y `npm run verify`.

## 6. Decisiones pendientes de la propuesta

- Confirmar lenguaje del servidor (Laravel/PHP vs. alternativa que domine el equipo).
- Licencia mensual o venta del sistema; primer proyecto piloto (GyV / Casa Verde / Inmobiliaria Huancayo u otro).
- Quién es dueño de fotos y código; contrato y adelanto antes de iniciar la v1.0.
- Tasas, mora, IGV y modelo de contrato por cada inmobiliaria.

## 7. Diseños de landing para el rubro (`plantillas/`)

**Galería:** https://www.sbmtech.pe/demos/inmobiliario/plantillas/
**Código:** `demos/inmobiliario/plantillas/` · **Skill:** `.agents/skills/inmobiliario-disenos/`

Tres plantillas originales de una sola página, con textos y marcas propias y fotografías referenciales compartidas en `demos/inmobiliario/assets/fotos/` (ver `docs/creditos-fotos-inmobiliario.md`), pensadas como punto de partida para inmobiliarias y proyectos de lotes. No copian código, textos, fotos ni marca de otras webs; replican patrones de diseño identificados en referencias del rubro.

| Plantilla | Estilo | Referencia de patrones | Secciones clave |
|---|---|---|---|
| `verde-corporativo.html` | Corporativo | Ancosur | Header píldora flotante, hero carrusel con tarjeta de datos en vidrio, 3 proyectos, cifras, pilares, testimonio, formulario WhatsApp + FAQ. |
| `lotes-valle.html` | Comercial | GyV Inmobiliaria | Hero azul con buscador, cinta animada, testimonios/métricas, filtro en vivo de proyectos, comparador «otros vs. nosotros», quiz de financiamiento de 4 pasos, formulario WhatsApp. |
| `residencial-violeta.html` | Editorial | Beatriz Campos | Header blanco flotante, hero atardecer con tarjeta de precio, tarjetas con pills, por qué elegirnos, pasos, galería, testimonio, oficinas, CTA degradado con formulario. |

- **Interacciones compartidas:** `assets/plantillas.js` (menú móvil, slider del hero, formularios que abren WhatsApp con el mensaje armado, filtro de proyectos, quiz de 4 pasos, animación de aparición). Sin scripts ni manejadores en línea; respeta `prefers-reduced-motion`.
- **Estilos:** `assets/verde.css`, `assets/valle.css`, `assets/violeta.css` y `assets/plantillas.css` (galería). Cada plantilla es autónoma y responsiva desde 360 px.
- **Fotografías:** `demos/inmobiliario/assets/fotos/*.webp` (13 imágenes referenciales: 7 de proyectos/entorno y 6 del recorrido). Se usan en heroes, tarjetas, galería y recorrido inmersivo. Créditos y licencias en `docs/creditos-fotos-inmobiliario.md`.
- **Previews:** `assets/preview-verde.webp`, `preview-valle.webp`, `preview-violeta.webp` (capturas de portada 1440×900 usadas en la galería).
- **Datos demostrativos:** marcas, cifras, precios, direcciones, teléfonos y testimonios son ficticios; las fotos son referenciales y no corresponden a propiedades reales. El pie indica «Diseño demo» y enlaza a SBM TECH. El número de WhatsApp de las plantillas es el de contacto comercial de SBM TECH; al personalizar se reemplaza por el del cliente.
- **Uso como skill:** la skill `inmobiliario-disenos` documenta paletas, tipografías, estructura de secciones y reglas de originalidad para replicar estos estilos o combinarlos en nuevas landings.
