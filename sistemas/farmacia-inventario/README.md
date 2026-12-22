# Inventario sencillo para farmacia

Aplicación independiente de OnTable e `inventario-main`. Incluye dashboard,
inventario actual, registro de productos y categorías, compras, ventas,
resúmenes por período y configuración. Guarda los datos en Google Sheets y Apps
Script. Los códigos de venta se generan en el servidor con formato
`VTA-AAAAMM-000001`; la secuencia se reinicia por mes. Las compras también
reciben un código automático.

## Alcance

- Catálogo con código automático, nombre comercial, principio activo,
  presentación, categoría, código de barras y precios.
- Registro de categorías y listado de las categorías ya usadas por productos.
- Entrada de stock por compra y venta con validación en el servidor.
- Venta con varios productos y un código único para toda la operación.
- Resúmenes filtrables por mes, historial de movimientos y alertas de stock mínimo.
- Hojas creadas/verificadas sin borrar datos existentes.

Esta versión usa stock simple por producto. **No administra lotes, fechas de
vencimiento, devoluciones, recetas, medicamentos controlados, comprobantes
tributarios ni integración con SUNAT.** No la uses como sistema regulatorio o
como única fuente de inventario para medicamentos sujetos a control especial.

## Configuración

1. Crea un Google Sheet nuevo y copia su ID desde la URL.
2. Abre `Code.gs` en Apps Script y configura `SPREADSHEET_ID`.
3. Reemplaza `API_KEY` por una clave aleatoria larga y privada.
4. Ejecuta `doPost` no es necesario desde el editor. Implementa el proyecto como
   aplicación web y copia la URL `/exec`.
5. Abre `index.html` desde un servidor local o hosting HTTPS.
6. En **Configuración**, pega la URL y la misma clave. Pulsa **Guardar y probar
   conexión** y luego **Crear/verificar hojas**.

La clave compartida es una barrera básica, no autenticación robusta: un usuario
autorizado de la aplicación puede verla en su navegador. Usa una implementación
restringida a cuentas autorizadas si está disponible para tu entorno. No
publiques el URL ni la clave. Para múltiples usuarios o datos sensibles, se
requiere una API con autenticación real y permisos por usuario.

## Comprobación local

```bash
npm test
```

La aplicación requiere conexión a Google Sheets para guardar y consultar datos.
