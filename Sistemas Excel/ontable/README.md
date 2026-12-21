# OnTable

Gestión de ventas, compras y gastos con salida directa para el contador, hecha
para negocios peruanos (micro, pequeñas y medianas empresas). La idea que la
originó es simple: el empresario registra lo que vende y lo que compra en el
momento, y esa misma información ya sale ordenada en el formato que el contador
necesita para declarar a SUNAT, sin que nadie vuelva a digitar nada.

Hay dos versiones de la aplicación:

| Versión | Dónde | Para quién |
|---|---|---|
| **Vanilla** | `index.html` en la raíz | Funciona abriendo el archivo en el navegador, sin instalar nada. |
| **Dashboard (React + Vite)** | `dashboard/` | La versión en evolución: panel de control, gastos, importación desde Excel. Requiere Node. |

Ambas comparten la misma lógica tributaria y los datos viven en el navegador
(localStorage) en ambas; se respaldan con un archivo JSON o con Excel.

## Cómo correr cada una

**Vanilla (raíz):** doble clic en `index.html` y listo. No tiene más ciencia.

**Dashboard:** necesita Node 18+ y corre con servidor propio — el navegador
bloquea los módulos ES si abres `dashboard/index.html` como archivo, por eso
"no abre con doble clic".

```bash
cd dashboard
npm install      # una vez
npm run dev      # abre http://localhost:5173
```

Para un paquete instalable sin Node (carpeta `dist/` en cualquier hosting
estático o servidor local): `npm run build` y servir `dashboard/dist/`.

## A quién le sirve

- **Al empresario:** le interesa saber cuánto vendió, cuánto debe de impuestos
  este mes y no pasarse de la fecha límite. No necesita saber qué es una base
  imponible: ingresa el importe total de la venta y el sistema separa el IGV solo.
- **Al contador:** recibe el Registro de Ventas y el de Compras en formato PLE
  (txt con pipes, como los pide SUNAT-SOL), además de CSV para Excel y un
  resumen con los montos del Formulario 621. Como el sistema soporta varias
  empresas, puede llevar a todos sus clientes desde una sola pestaña del
  navegador y generar el paquete de cada uno en un par de clics.

## Cómo funciona, sección por sección

### 1. Configuración (esto se hace una vez)

Antes de registrar nada se crea la empresa: razón social, RUC de 11 dígitos,
dirección y **régimen tributario**. El régimen no es un dato decorativo: define
qué comprobantes se pueden usar y cómo se calcula la renta mensual.

| Régimen | Renta mensual | Detalle |
|---|---|---|
| Nuevo RUS | 1% de ingresos netos | Solo boletas; el sistema bloquea intentar registrar facturas de venta |
| RER | 1.5% de ingresos netos | El pago mensual es a cuenta de la renta anual (3% de la renta neta) |
| MYPE Tributario | Pago a cuenta del 1% | Anual: 10% hasta 15 UIT de renta neta, 29.5% por el exceso |
| Régimen General | Pago a cuenta del 1% | Anual: 29.5% de la renta neta |

Aquí también se definen las **series** (F001 para facturas, B001 para boletas por
defecto) y desde dónde arranca la numeración. Cada vez que se registra una venta
con factura o boleta, el correlativo sube solo.

Si atiendes varios negocios (o eres contador con varios clientes), se crea un
espacio de trabajo por empresa y se cambia entre ellas con el selector. Cada
empresa tiene sus ventas, compras y numeración completamente separadas.

**Respaldo:** el botón "Exportar respaldo" baja un JSON con todas las empresas
y sus movimientos. "Importar respaldo" lo restaura (útil para pasar los datos
a otra computadora o para que el contador tenga la copia del cliente). Vale la
pena hacerlo seguido, porque los datos viven solo en ese navegador.

**Sincronización con Google Sheets (solo versión dashboard):** en
Configuración hay una tarjeta que guarda ese mismo respaldo en un Google Sheet
tuyo vía Apps Script, con dos botones: "Subir respaldo a Sheets" y "Restaurar
desde Sheets". Es el mismo mecanismo del tutorial "Conecta tu Dashboard con
Google Sheets" (crear un Sheet, pegar el código `dashboard/apps-script/Code.gs`
en Extensiones > Apps Script e implementarlo como aplicación web), pero
adaptado a OnTable: en lugar de una hoja por tabla, el Sheet guarda el
respaldo completo troceado en una pestaña RESPALDO. Así una computadora sube
y otra baja, sin pasar archivos por correo ni USB. La sincronización sigue
siendo manual (no hay auto-guardado ni detección de conflictos: quien sube
último reemplaza lo que había en el Sheet).

### 2. Ventas y Compras

Los dos formularios funcionan igual. Lo que se pide es lo mínimo que SUNAT
necesita de un comprobante:

- fecha, tipo de comprobante (factura, boleta, nota de crédito o débito),
  serie y número;
- datos del cliente o proveedor: tipo de documento (RUC, DNI, carnet de
  extranjería, pasaporte o "no registrado" para consumidor final), número y nombre;
- tipo de operación: **gravada** (lleva IGV del 18%), exonerada o inafecta;
- el importe total.

El sistema calcula en vivo el desglose: si anotas S/ 1,180 en una venta gravada,
muestra "Base S/ 1000.00 + IGV S/ 180.00". Internamente guarda el monto separado
en base gravada, IGV, exoneradas e inafectas, que es exactamente como después se
arma el libro. Si un día cambia la tasa del IGV, solo se ajusta la constante
`IGV_TASA` en `js/tax.js`.

Las notas de crédito y débito se registran como cualquier comprobante, pero al
sumar el mes **restan** (y pueden referenciar el documento original que
modifican, que es lo que espera el PLE). Un comprobante mal registrado no se
borra de la tabla: se **anula**, y queda en el libro con estado 9 como pide
SUNAT, pero deja de contar para los impuestos.

Al elegir el tipo de comprobante, la serie y el número se autocompletan con el
siguiente correlativo disponible.

### 3. Libros y PLE

Genera los dos libros que sostienen la declaración mensual:

- **Registro de Ventas (PLE 14.1, código 070000)**: 29 campos por línea.
- **Registro de Compras (PLE 8.1, código 080000)**: 34 campos por línea.

Ambos salen como `.txt` con campos separados por `|`, con el nombre de archivo
que usa SUNAT (`LE{RUC}{AAAA-MM}00{libro}...txt`, considerando el último dígito
del RUC). Una línea de venta se ve así:

```
20250500|1|1|10/05/2025||01|F001|1|6|20100047218|CLIENTE A SAC|1000.00|180.00|0.00|0.00|0.00|0.00|0.00|0.00|0.00|1180.00|1.000|||||10/05/2025|1|
```

Los comprobantes anulados se incluyen con importes en cero y estado `9`. También
hay CSV para Excel (separador `;`, con BOM, para que abran bien en Excel en
español) de ambos registros, por si el contador prefiere trabajarlos en planilla
antes de convertirlos.

Este PLE es una versión base: revisa con tu contador la estructura vigente del
periodo (y la carátula) antes de subir el archivo a SUNAT-SOL. Prefiero decirlo
claro ahora que a alguien lo suba sin validar.

### 4. Resumen 621

Elige el periodo, anota el saldo a favor de IGV del mes anterior si lo hay, y el
sistema arma la determinación:

```
IGV ventas  -  IGV compras (crédito fiscal)  -  saldo a favor anterior  =  IGV por pagar
ingresos netos × tasa del régimen                                    =  renta mensual
```

Muestra el total a declarar y el **vencimiento estimado**: el día lo da el último
dígito del RUC (entre el 12 y el 18) y la fecha cae en el mes siguiente al
periodo — el periodo de mayo se declara en junio. La tabla de días es
orientativa; el calendario exacto lo publica SUNAT cada mes y conviene
confirmarlo ahí.

### 5. Panel

KPIs del periodo elegido (ventas netas, IGV de ventas, IGV de compras, IGV por
pagar, renta mensual y vencimiento) más un gráfico de los últimos 12 meses de
ventas contra compras. Sirve para darse cuenta a tiempo de que el mes viene
cargado en IGV por pagar.

## Versión dashboard (React + Vite)

La carpeta `dashboard/` es la misma lógica reorganizada para crecer, siguiendo
el enfoque de dashboard interactivo sobre planilla: la pantalla principal son
KPIs y gráficos, y detrás hay una capa de datos intercambiable.

```bash
cd dashboard
npm install     # una sola vez
npm run dev     # abre en localhost:5173
npm run build   # genera dist/ (archivos estáticos, servibles en cualquier hosting)
```

Estructura:

```
dashboard/src/
├── lib/
│   ├── tax.js      Núcleo tributario (idéntico en espíritu al de la versión vanilla)
│   ├── ple.js      PLE 14.1 / 8.1, CSV, resumen 621
│   ├── store.js    Capa de datos con patrón adaptador
│   └── excel.js    Plantilla, importación y exportación multi-hoja (SheetJS)
├── components/     Dashboard, Movimientos, Libros, Resumen621, ExcelPanel, Configuracion
└── App.jsx         Navegación, empresa activa, estado global
```

### Qué agrega esta versión

- **Inventario** con productos y categorías por empresa: stock, stock mínimo
  con alerta de reposición, valorización al costo y a precio de venta, y
  edición completa. Las ventas y compras pueden ligarse a un producto: la
  cantidad mueve el stock y anular el registro lo revierte.
- **Migración desde Excel**: la plantilla trae hojas PRODUCTOS y CATEGORÍAS;
  al importar, el código del producto es la llave — si existe se actualiza,
  si no se crea. Sirve tanto para la carga inicial como para actualizaciones
  periódicas del conteo físico. El proceso completo está en
  [IMPLEMENTACION.md](IMPLEMENTACION.md).
- **Gastos** como categoría propia (renta, luz, pasajes, etc.), distinto de
  compras de mercadería. Un gasto con factura gravada suma al crédito fiscal
  del IGV; sin documento sirve solo para la ganancia del negocio. La ganancia
  se calcula como ingresos netos − compras netas − gastos.
- **Panel con KPIs y gráfico mensual** de los últimos 12 meses (Chart.js).
- **Excel como medio de entrada y salida**: se baja una plantilla con las hojas
  VENTAS, COMPRAS, GASTOS, PRODUCTOS y CATEGORÍAS, se llena en Excel (o Google
  Sheets) y se importa; o se exporta todo el periodo a un libro con una hoja
  RESUMEN 621 incluida.
- **Anulaciones** con estado 9 en los libros, numeración automática por serie
  y multi-empresa para el contador.

### ¿Excel como base de datos?

Es la pregunta honesta detrás de esta versión, y la respuesta corta es: sirve
como **interfaz**, no como base de datos. Para una micro empresa que llena su
planilla en la bodega, importar y exportar Excel es lo más cercano a lo que ya
hace; eso funciona bien y por eso está incorporado. Pero como almacenamiento
central tiene problemas serios: no hay control de concurrencia (dos personas
editando el mismo archivo generan conflictos), no hay validación (un número
escrito como texto rompe una columna entera), no hay historial ni permisos, y
los archivos se corrompen o duplican con el tiempo. La evidencia de esto es el
propio proyecto de inventario del que OnTable salió: necesitó Google Sheets más
Apps Script como backend solo para que varias personas pudieran trabajar sobre
la misma planilla.

Por eso la capa de datos es un adaptador: hoy guarda en localStorage, mañana el
mismo contrato puede apuntar a Google Sheets (para quien ya vive en Sheets), a
Supabase o a un backend propio, sin reescribir la interfaz ni la lógica
tributaria. Ese es el camino de escalado: empezar con Excel y localStorage, y
cuando el negocio o el contador necesiten datos compartidos en línea, se cambia
el adaptador, no el sistema.

## Versión vanilla (raíz)

Todo corre en el navegador, sin build ni dependencias propias: Chart.js y Font
Awesome se sirven desde copias locales (`vendor/` y `assets/vendor/`), junto con
el CSS heredado del proyecto de inventario de donde salió esto.

```
ontable/
├── index.html            La interfaz completa (una sola página, secciones con tabs)
├── css/estilo.css        Estilos
├── vendor/               Copias locales de librerías del navegador (Chart.js)
├── tests/                Pruebas del núcleo (Node)
├── js/
│   ├── tax.js            Regímenes, IGV, cálculo de importes, sumas, resumen 621
│   ├── ple.js            Generadores de PLE 14.1 / 8.1, CSV y resumen
│   ├── store.js          Persistencia en localStorage y respaldos
│   └── app.js            Toda la lógica de pantalla
└── docs/
    └── investigacion.md  De dónde salió el sistema: regímenes, libros y el problema real
```

Algunos detalles de implementación por si quieres meterle mano:

- **Datos:** cada empresa tiene un registro propio en localStorage
  (`ontable_datos_{id}` con `{ ventas: [], compras: [] }`) y la lista de empresas
  vive en `ontable_empresas`. Cada comprobante guarda su base, IGV y total ya
  calculados, no el importe crudo, para que los libros y el resumen no dependan
  de recálculos.
- **Separación de capas:** `tax.js` y `ple.js` no tocan el DOM ni el
  localStorage. Las pruebas de `tests/` los cargan en Node y cubren cálculos,
  PLE, CSV, inventario y respaldos (`npm test` desde la raíz del repositorio).
- **Fechas:** se guardan en formato ISO (`2025-05-10`) y se convierten a
  `dd/mm/aaaa` solo al exportar.
- **Notas de crédito/débito:** referencian el comprobante original (fecha, tipo,
  serie y número), que se exporta en el PLE. En los totales la nota de crédito
  resta y la de débito suma.

## Pruebas

Desde la raíz del repositorio:

```bash
npm test
```

Incluye las suites de OnTable en `tests/`: núcleo tributario y PLE de ambas
versiones, inventario, movimientos de stock, anulaciones y validación de
respaldos. Para probar solo OnTable:

```bash
node --test "Sistemas Excel/ontable/tests/vanilla-core.test.js" "Sistemas Excel/ontable/tests/dashboard-core.test.mjs"
```

## Limitaciones actuales (sin adornos)

- No emite comprobantes electrónicos ni obtiene CDR: OnTable **registra** los
  documentos; emitir CPE requiere un proveedor autorizado (PSE) u operar como
  emisor electrónico en el SEE-SOL de SUNAT.
- El PLE no incluye carátula ni valida contra la estructura oficial del periodo.
- No lleva planilla (PDT 601), detracciones ni retenciones.
- La versión vanilla no incluye inventario; el dashboard sí (productos, stock,
  mínimos y valorización). Siguen pendientes las cuentas por cobrar y por pagar.
- Los datos de una empresa todavía no se sincronizan solos entre navegadores:
  el traspaso es por archivo (respaldo JSON, Excel o PLE/CSV) o a mano con la
  sincronización de Google Sheets (subir/restaurar desde Configuración).

## Por hacer

- Validar el PLE contra la estructura oficial vigente con un contador.
- Evolucionar la sincronización con Google Sheets hacia un adaptador completo
  (`GoogleSheetsAdapter` ya existe como borrador en
  `dashboard/src/lib/store.js`) con guardado automático y control de
  concurrencia.
- Sincronización entre empresario y contador sin traspaso manual de archivos.
- Cuentas por cobrar y por pagar.
- Ajuste automático de UIT por año.

Para instalar el sistema en una empresa y migrar su lista de productos desde
Excel, ver [IMPLEMENTACION.md](IMPLEMENTACION.md).
