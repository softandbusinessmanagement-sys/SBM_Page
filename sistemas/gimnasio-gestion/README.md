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
Las cuatro landings fueron rediseñadas con información pública real de DMA GYM
(dirección, teléfonos, horarios, disciplinas y promociones publicadas en sus
redes) y fotos/afiches de su Instagram oficial. La estructura sigue buenas
prácticas de webs de gimnasios: hero con llamada a la acción, beneficios,
disciplinas, planes, horarios, comunidad, ubicación, preguntas frecuentes y
contacto por WhatsApp. En móvil incluyen navegación por secciones y accesos
persistentes a planes y WhatsApp. Las fotos procesadas están en
`dma-demos/assets/fotos/`, el logo en `dma-demos/assets/logo-dma.png` y los
estilos nuevos en `dma-demos/dma-landing.css`; fuentes y créditos en
`docs/creditos-fotos-dma-gym.md`.

Las tarifas y horarios mostrados son referencias de publicaciones oficiales y
deben confirmarse con el gimnasio antes de publicar la web final. El formulario
solo prepara un mensaje de WhatsApp: no guarda datos ni envía correos.
La propuesta complementaria `dma-demos/app-socios.html` contiene un prototipo
navegable para consultar rutinas, seguir una sesión y revisar avances. Usa
datos ficticios en memoria: no crea cuentas, valida membresías ni guarda
información real. Las rutinas son ejemplos y el concepto mantiene al entrenador
como responsable de personalizarlas.

El proyecto [openGym](https://github.com/DuarteSantos8/openGym) se tomó solo
como referencia funcional; no se reutilizó su código ni sus recursos. Su
licencia es AGPL-3.0, que debe evaluarse si se decide adaptar o distribuir ese
software en una siguiente fase.

## Módulos

Dashboard, configuración, clientes, planes, membresías, pagos, asistencias,
productos, ventas y detalle de ventas, inventario, proveedores, compras,
personal, servicios, caja, gastos y reportes. La demo enlaza estos módulos:

- La membresía calcula su vencimiento a partir del plan; los pagos parciales
  conservan el saldo pendiente. Además de activa, vencida y por vencer, una
  membresía puede quedar **suspendida** (bloquea el ingreso hasta reactivarla)
  y admite **restricciones de acceso** que también deniegan el paso.
- Desde Clientes, el botón **Inscribir** lleva a Membresías con el cliente ya
  seleccionado. El panel de **ciclo de vida** permite renovar (la nueva empieza
  al terminar la actual), cambiar de plan (cierra la actual y aplica el saldo no
  consumido a la nueva) o finalizar una membresía conservando su historial.
- La caja separa cada movimiento por **área**: Gimnasio, Tienda u Operación.
  Reportes muestra un bloque independiente para cada área, con sus propios
  indicadores, tablas y filtros, y exporta cada una a un Excel distinto.
- La exportación Excel usa ExcelJS (incluido en `assets/vendor/exceljs/`) y
  genera hojas separadas, fórmulas, filtros y gráficos. También hay una
  exportación CSV de movimientos detallados.
- Los clientes pueden tener una **identificación biométrica simulada**: la
  demo genera solo un identificador de plantilla y registra el consentimiento
  del cliente (autorizado, revocado o sin registro). No se almacenan imágenes
  de huellas.
- El acceso de asistencia sigue el flujo completo: el cliente coloca la huella
  (lector simulado), el sistema lo identifica, consulta su membresía y si está
  activa registra el ingreso con fecha y hora; si está vencida, suspendida,
  restringida o el cliente ya había ingresado ese día (control de duplicados),
  muestra una alerta y deja el intento en el historial. Existe el respaldo
  manual por DNI o código con las mismas validaciones.
- El dashboard incluye clientes que ingresaron hoy, membresías vencidas y
  horarios de mayor asistencia (ingresos permitidos por hora, últimos 30 días).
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
`SERVICIOS`, `CAJA`, `GASTOS` y `REPORTES`. Las hojas `CLIENTES` y
`MEMBRESÍAS` incorporaron las columnas de consentimiento/plantilla biométrica
y de restricciones: si ya tenías una hoja conectada con la estructura
anterior, crea una hoja nueva para esta versión; la app nunca modifica hojas
con encabezados distintos.

## Estructura y campos nuevos

Las hojas de Google Sheets mantienen la estructura de columnas original. Los
campos nuevos (área de caja, motivo de cierre, membresía reemplazada) funcionan
en la demo local y en los reportes; en una hoja conectada se conservan el estado
de la membresía, los pagos y el resto de columnas existentes. Si necesitas que
todos los campos nuevos se guarden en Sheets, crea una hoja nueva con encabezados
actualizados.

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
cp Code.gs /tmp/Code.check.js && node --check /tmp/Code.check.js
```
