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

Los flujos gratuitos trabajan en el navegador. Consulta [el alcance y las limitaciones de cada herramienta](tools/README.md). Los planes de pago todavía no están conectados. El formulario de contacto prepara un correo usando la aplicación de correo configurada en el dispositivo; no hay un servidor que reciba formularios.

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
