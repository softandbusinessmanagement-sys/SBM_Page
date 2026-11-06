# Herramientas de SBM TECH

Las veinte herramientas del catálogo tienen un flujo de navegador local. No requieren cuenta y no sincronizan datos con un servidor. Las funciones que necesitan IA remota, alojamiento público, firma digital certificada, pagos o una base de datos multiempresa no se presentan como disponibles.

| Herramienta | Ruta | Flujo principal |
|---|---|---|
| EXCELPRO | `excelpro/index.html` | Importa, limpia, compara y transforma archivos Excel/CSV. |
| DOCUPRO | `docupro/index.html` | Genera documentos PDF empresariales desde formularios. |
| PDFMASTER | `pdfmaster/index.html` | Une y divide archivos PDF; extrae, elimina, rota y reordena páginas; convierte imágenes a PDF y páginas a PNG; exporta texto a TXT/DOCX; añade numeración, marca de agua o una firma visual; vuelve a guardar el PDF con object streams. |
| COTIZAPRO | `cotizapro/index.html` | Crea y administra cotizaciones con catálogo de productos, clientes opcionales, descuentos por línea y globales, impuestos configurables, cargos, historial y salida imprimible/guardable como PDF desde el navegador. |
| CALCULAPRO | `calculapro/index.html` | Calcula impuesto configurable, detracciones estimadas, capitalización, rentabilidad, comisiones, CTS simplificada, estadísticas y un calendario de amortización completo exportable a CSV. |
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
| MENUPRO | `menupro/index.html` | Edita identidad, productos, categorías, precios y disponibilidad; guarda un borrador, previsualiza, imprime o descarga una carta HTML autónoma. No publica una URL. |
| BIOPRO | `biopro/index.html` | Crea una tarjeta profesional descargable como HTML local. No la aloja en internet. |
| WEBTOOLS PRO | `webtools/index.html` | Valida JSON, transforma URL/Base64, cuenta palabras, crea contraseñas y convierte colores. |

## Diseño y organización

Las páginas comparten un sistema visual azul noche, azul profundo, blanco cálido y oro como acento. Los estilos comunes están en `../assets/css/tools.css`; las once herramientas de formularios reutilizan `shared/tool-suite.css` y `shared/tool-suite.js`. Las otras nueve conservan sus flujos propios, pero usan la misma base visual.

El lenguaje de cada pantalla describe el alcance real: las herramientas de IA basadas en plantillas no se presentan como modelos de IA, los documentos se identifican como borradores cuando corresponde y las estimaciones no se anuncian como resultados exactos. Los formularios compartidos incluyen validación nativa para los campos esenciales y límites no negativos en entradas numéricas.

## Alcance y dependencias

- Las operaciones y contadores son locales al navegador. No hay cuentas, sincronización, backend ni recuperación de datos entre dispositivos.
- COTIZAPRO guarda empresa, catálogo, clientes optativos y cotizaciones en `localStorage` del navegador. Los cálculos usan céntimos y tasas configurables; los precios con impuesto incluido se desglosan, y cada línea/cargo puede marcarse como no afecto. Imprimir o compartir no cambia el estado de una cotización: el usuario actualiza manualmente su estado en el historial. La salida PDF se genera mediante la función de impresión del navegador; no es una factura electrónica ni valida obligaciones tributarias. No hay sincronización ni herramienta de exportación en esta versión; los datos pueden perderse al limpiar el almacenamiento del navegador.
- CALCULAPRO habilita todas las calculadoras sin límites de uso. Las tasas tributarias/detracción se ingresan o editan; la amortización muestra hasta 600 cuotas y puede exportarse a CSV. La proyección financiera supone una tasa anual nominal con capitalización mensual, y CTS es una estimación simple que no considera todos los componentes laborales. Las estadísticas interpretan los valores como población y aceptan hasta 10 000 datos. Los contadores son locales e informativos; los pagos y planes de pago no están activos.
- Los planes de pago son referenciales y no se pueden activar. Ninguna selección local otorga funciones Premium; no hay pasarela de pago conectada.
- PDFMASTER usa PDF-Lib, PDF.js y JSZip desde CDN. Los documentos se procesan localmente y la sesión admite hasta 100 MB de archivos en total. La vista de organización limita las miniaturas a 200 páginas; exportar PDF a imágenes y dividir por páginas admite hasta 100 páginas/grupos por operación. La conversión a DOCX extrae texto y separa páginas, pero no reconstruye el diseño; la extracción de texto no incluye OCR. La firma insertada es una imagen visible, no una firma digital certificada. La optimización estructural puede no reducir el tamaño y no realiza compresión con pérdida. No se ofrece cifrado ni desbloqueo de PDF en el navegador.
- QRBUSINESS y LINKPRO usan una copia local de QRCode.js; generan QR estáticos. Los QR dinámicos requieren un backend de redirección.
- CVPRO y LEGALDOC preparan documentos para imprimir o guardar como PDF desde el navegador.
- MENUPRO guarda un borrador local y descarga una página HTML autónoma que incluye búsqueda local. El archivo debe alojarse para obtener una URL pública. BIOPRO descarga una tarjeta HTML local y también requiere alojamiento para compartirla como sitio.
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
