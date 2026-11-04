# Herramientas de SBM TECH

Las veinte herramientas del catálogo tienen un flujo de navegador local. No requieren cuenta y no sincronizan datos con un servidor. Las funciones que necesitan IA remota, alojamiento público, firma digital certificada, pagos o una base de datos multiempresa no se presentan como disponibles.

| Herramienta | Ruta | Flujo principal |
|---|---|---|
| EXCELPRO | `excelpro/index.html` | Importa, limpia, compara y transforma archivos Excel/CSV. |
| DOCUPRO | `docupro/index.html` | Genera documentos PDF empresariales desde formularios. |
| PDFMASTER | `pdfmaster/index.html` | Une, extrae y reordena páginas; vuelve a guardar PDF sin garantizar menor tamaño, extrae texto o exporta una página a PNG; agrega una firma visible. |
| COTIZAPRO | `cotizapro/index.html` | Calcula subtotales e IGV y prepara cotizaciones imprimibles. |
| CALCULAPRO | `calculapro/index.html` | Calcula IGV, detracciones estimadas, cuotas, rentabilidad, comisiones y estadísticas. |
| CONSTRUCALC | `construcalc/index.html` | Estima materiales, cobertura y presupuesto con supuestos visibles. |
| PROMPTIA | `promptia/index.html` | Construye y copia prompts; no ejecuta modelos de IA. |
| MARKETINGAI | `marketingai/index.html` | Genera borradores de publicaciones mediante plantillas; no publica ni llama a un modelo de IA. |
| QRBUSINESS | `qrbusiness/index.html` | Genera y descarga códigos QR y hojas de hasta 20 códigos. |
| CVPRO | `cvpro/index.html` | Organiza y prepara un CV imprimible o guardable como PDF desde el navegador. |
| CODERAI | `coderai/index.html` | Formatea JSON, codifica URL/Base64, prueba regex y construye consultas SQL. No ejecuta código ni consulta IA. |
| ESTUDIAI | `estudiai/index.html` | Convierte pares de preguntas y respuestas en tarjetas de estudio y práctica. |
| NEGOCIAI | `negociai/index.html` | Estructura una idea, genera pasos de validación y estima punto de equilibrio. No utiliza un modelo de IA. |
| STOCKCALC | `stockcalc/index.html` | Calcula reposición, cobertura, rotación estimada y valor de existencias. |
| PRECIOPRO | `preciopro/index.html` | Desglosa costos, precio sugerido, margen e IGV ingresado. |
| LEGALDOC | `legaldoc/index.html` | Genera borradores imprimibles de comunicaciones y documentos internos. |
| LINKPRO | `linkpro/index.html` | Prepara enlaces de contacto y un QR estático de WhatsApp. |
| MENUPRO | `menupro/index.html` | Guarda un borrador local y descarga una carta digital HTML. No publica una URL. |
| BIOPRO | `biopro/index.html` | Crea una tarjeta profesional descargable como HTML local. No la aloja en internet. |
| WEBTOOLS PRO | `webtools/index.html` | Valida JSON, transforma URL/Base64, cuenta palabras, crea contraseñas y convierte colores. |

## Diseño y organización

Las páginas comparten un sistema visual azul noche, azul profundo, blanco cálido y oro como acento. Los estilos comunes están en `../assets/css/tools.css`; las once herramientas de formularios reutilizan `shared/tool-suite.css` y `shared/tool-suite.js`. Las otras nueve conservan sus flujos propios, pero usan la misma base visual.

El lenguaje de cada pantalla describe el alcance real: las herramientas de IA basadas en plantillas no se presentan como modelos de IA, los documentos se identifican como borradores cuando corresponde y las estimaciones no se anuncian como resultados exactos. Los formularios compartidos incluyen validación nativa para los campos esenciales y límites no negativos en entradas numéricas.

## Alcance y dependencias

- Las operaciones y contadores son locales al navegador. No hay cuentas, sincronización, backend ni recuperación de datos entre dispositivos.
- Los planes de pago son referenciales y no se pueden activar. Ninguna selección local otorga funciones Premium; no hay pasarela de pago conectada.
- PDFMASTER usa PDF-Lib y PDF.js desde CDN. La protección con contraseña no está habilitada; su firma es una marca visible y no una firma digital certificada. La exportación a Word extrae texto, no reconstruye el diseño del PDF.
- QRBUSINESS y LINKPRO usan una copia local de QRCode.js; generan QR estáticos. Los QR dinámicos requieren un backend de redirección.
- CVPRO y LEGALDOC preparan documentos para imprimir o guardar como PDF desde el navegador.
- MENUPRO y BIOPRO descargan sitios HTML estáticos. Para que otros los visiten hace falta alojar esos archivos y compartir una URL.
- PROMPTIA y MARKETINGAI son generadores de plantillas, no servicios de IA.
- Las calculadoras de construcción, detracción y beneficios laborales muestran aproximaciones. Confirma normas, tasas, medidas y especificaciones aplicables antes de tomar decisiones.
- DOCUPRO usa jsPDF desde CDN. Sin conexión, las exportaciones que dependen de esa biblioteca no se pueden generar.

Los archivos de `shared/auth`, `shared/subscriptions` y `shared/config` son una base de integración Firebase que no está conectada. Para añadir cuentas reales, sincronización, pagos o prestaciones con IA hace falta configurar y desplegar servicios backend y sus credenciales.

## Abrir localmente

Desde la raíz del proyecto ejecuta:

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000` para el catálogo o las rutas indicadas en la tabla. Para las dependencias de CDN se necesita conexión a internet.
