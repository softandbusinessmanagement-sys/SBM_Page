# Panel SBM · demo pública por rubro

- Catálogo público de demos y paneles: `/demos/panel-sbm/index.html`.
- Demo interactiva: `/sistemas/panel-sbm/index.html` (acepta `?rubro=` y `?modulo=`).

Demo interactiva del sistema **Panel SBM** (SBM TECH) para negocios pequeños del Perú: ventas (POS), caja, stock, clientes, agenda, compras y gastos, reportes, libro para el contador y ajustes.

## Qué muestra la demo

- **8 rubros:** veterinaria, petshop, cafetería, peluquería, barbería, ropa, bodega y ferretería.
- **50 clientes inventados por rubro** con DNI, teléfonos y nombres de muestra no reales (`00000001`, `000 000 001`, etc.).
- **Dos meses y medio de ventas de ejemplo** (octubre a diciembre de 2026), caja diaria, compras, gastos, movimientos de stock, citas y atenciones según el rubro.
- Selector de rubro en la parte superior para cambiar de negocio sin recargar la página.
- Enlace directo por rubro: `index.html?rubro=barberia` (valores: `veterinaria`, `petshop`, `cafeteria`, `peluqueria`, `barberia`, `ropa`, `bodega`, `ferreteria`).

En la demo pública los datos se generan de forma determinista en memoria (`VITRINA = true`) con las mismas acciones del panel; **no se guardan en el navegador** y al recargar se reinicia la muestra. La barra superior indica «Datos de ejemplo: 50 clientes inventados».

## Archivos

- `index.html`: página pública con metadatos SEO, Open Graph y carga de scripts externos (compatible con la CSP del sitio).
- `panel-sbm.css`: estilos originales de la demo.
- `negocio-demo.js`: `var NEGOCIO = null, VITRINA = true;` para el modo demostración con selector de rubro.
- `panel-sbm-core.js`: esquema de tablas, validaciones, reglas de negocio, reportes y exportación.
- `panel-sbm-app.js`: interfaz, enrutado de módulos y datos de ejemplo (`RUBROS` + `sembrar`).
- `../../assets/js/cookies.js`: aviso de consentimiento de cookies del sitio.
- `../../assets/js/medidor.js`: medición agregada de clics de WhatsApp (solo con consentimiento).

La demo proviene del paquete **Panel SBM** entregado en diciembre de 2026 (HTML de demostración por rubro, plantilla sin internet, Google Sheets/Apps Script, esquema SQL y Excel de ejemplo). Se separaron CSS y JS para cumplir la CSP estricta de `sbmtech.pe` (sin scripts ni manejadores en línea) y se añadió soporte para `?rubro=`.

## Alcance y límites

- Todos los nombres, documentos, teléfonos, importes, ventas, citas y movimientos son **datos ficticios de ejemplo**; no corresponden a clientes ni operaciones reales.
- Esta muestra no se conecta a Google Sheets, Supabase ni ningún servidor; funciona completamente en el navegador.
- No emite comprobantes electrónicos ni declara impuestos: la pestaña «Para el contador» solo ordena y resume la información para revisión.
- La versión completa con guardado local (IndexedDB), Google Sheets y Excel se distribuye por separado en el paquete Panel SBM; el generador de demos por cliente (`hacer_demos.py` + `negocios.json`) sigue disponible en ese paquete para crear hasta 50 demos con nombre, rubro y color propios.
- Para publicar la demo de un cliente real, revisar precios, stock y nombre del negocio antes de compartirla.
