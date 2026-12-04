# DMA GYM: demo de gestión

Demo web de gestión para DMA GYM. La presentación personalizada abre
`index.html?demo=local`: muestra datos ficticios, permite interactuar y conserva
los cambios solo mientras la página está abierta. Ese modo no lee credenciales
ni se conecta a Google Sheets. La integración opcional con Sheets se mantiene
disponible fuera del modo local.

## Propuestas DMA GYM

Abre `dma-demos/index.html` para elegir entre cuatro conceptos de landing page:
**Movimiento** (comunidad y bienestar), **Propuesta web**, **Legado** (negro y
dorado) y **Potencia** (rojo y negro), cada uno en su propio archivo HTML.
Comparten la misma propuesta funcional y abren el mismo panel en modo local con
datos de ejemplo. Las imágenes entregadas para el diseño están en
`dma-demos/assets/`.

## Módulos

Dashboard, configuración, clientes, planes, membresías, pagos, asistencias,
productos, ventas y detalle de ventas, inventario, proveedores, compras,
personal, servicios, caja, gastos y reportes. La demo enlaza estos módulos:

- La membresía calcula su vencimiento a partir del plan; los pagos parciales
  conservan el saldo pendiente.
- El acceso de asistencia requiere una membresía pagada y vigente.
- Las ventas descuentan existencias; las compras y los ajustes las actualizan.
- Pagos, ventas y egresos registrados desde sus módulos generan movimientos de
  caja para los resúmenes.
- En Configuración puedes ajustar los métodos de pago, categorías y tipos de
  movimiento; sus listas se separan por comas.

Los datos de muestra son ficticios. Revisa las limitaciones y pasos de seguridad
antes de conectar información real de clientes.

## Conectar una hoja nueva

1. Crea un Google Sheet vacío para este gimnasio.
2. En **Extensiones → Apps Script**, copia `Code.gs`.
3. En el código, reemplaza `SPREADSHEET_ID` por el ID de la hoja y
   `API_KEY` por una clave larga y única. No reutilices claves.
4. Implementa el proyecto como aplicación web y copia la URL que termina en
   `/exec`.
5. Abre `index.html` desde un servidor HTTPS o localhost, entra a
   **Configuración**, guarda la URL y la clave.
6. Pulsa **Probar conexión** y luego **Crear hojas y cargar datos demo**. Esta
   acción crea las pestañas y solo carga la muestra si las tablas están vacías;
   nunca reemplaza registros existentes.
7. Para abrir después los datos reales usa **Conectar y cargar datos**.

Apps Script crea las hojas `DASHBOARD`, `CONFIGURACIÓN`, `CLIENTES`, `PLANES`,
`MEMBRESÍAS`, `PAGOS`, `ASISTENCIAS`, `PRODUCTOS`, `VENTAS`,
`DETALLE_VENTAS`, `INVENTARIO`, `PROVEEDORES`, `COMPRAS`, `PERSONAL`,
`SERVICIOS`, `CAJA`, `GASTOS` y `REPORTES`.

## Alcance y seguridad

- La conexión usa una clave compartida y la demo la conserva en el
  almacenamiento local del navegador. Esto **no es autenticación robusta**.
- Apps Script y la hoja deben estar limitados a la cuenta/usuarios autorizados;
  evita publicar una implementación con acceso público para guardar datos
  reales. No ingreses información sensible hasta que configures y pruebes los
  permisos y respaldos.
- Está pensada para una persona a la vez. La revisión de versión reduce el
  riesgo de reemplazar cambios desactualizados; no es un sistema multiusuario
  transaccional.
- Las hojas `DASHBOARD` y `REPORTES` son resúmenes generados por la aplicación.
  No edites directamente las hojas mientras la app está conectada.
- La demo no emite comprobantes tributarios ni sustituye la revisión de un
  contador. El DNI, teléfono y correo de los registros de muestra no pertenecen
  a clientes reales.

## Pruebas locales

```bash
node --test tests/gym-domain.test.cjs
node --check app.js
node --check gym-domain.js
node --check Code.gs
```
