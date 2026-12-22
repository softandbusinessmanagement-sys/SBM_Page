# Gestión veterinaria

Aplicación web de gestión para una clínica veterinaria y petshop. Organiza el
registro de clientes y mascotas, atenciones con servicios y medicamentos,
hospitalización, inventario, compras, ventas y un resumen financiero.

## Versiones

- `index.html`: versión original para iniciar los registros del negocio.
- `demo.html`: abre **Inventario Demo - Veterinaria**, con 10 clientes, 20
  pacientes, 100 productos, servicios, historias clínicas y movimientos
  ficticios. Incluye tarjetas de descuento, inventario separado para las
  atenciones y el petshop, y boletas internas diferentes para cada venta.
  La demo no usa base de datos ni sincronización: sus cambios quedan solamente
  en el almacenamiento local de ese navegador y se pueden borrar con
  **Restablecer demo**.

## Flujo de trabajo

1. **Configura los catálogos:** revisa las categorías de productos y las tarifas
   de Servicios. Ambos catálogos se pueden crear, editar o eliminar; los
   registros utilizados por movimientos históricos quedan protegidos.
2. **Registra clientes y pacientes:** cada mascota tiene un D.I. / código
   único; puedes consultar su historial clínico con ese código. Desde una
   atención también puedes añadir rápidamente un cliente o paciente.
3. **Registra compras:** selecciona un producto, cantidad, costo y proveedor.
   El sistema suma stock y anota el egreso.
4. **Registra una atención integral:** selecciona cliente, paciente, servicio,
   profesional y fecha; agrega medicamentos o insumos. La tarjeta aplica 10%
   en servicios veterinarios y productos de farmacia. Los baños tienen una
   tarjeta separada: el primer baño suma dos sellos, los siguientes uno y al
   llegar a diez se habilita un baño gratis. El inventario se descuenta al
   guardar la atención.
5. **Registra hospitalización y ventas:** los ingresos y altas de internado
   añaden las tarifas correspondientes; las ventas de petshop descuentan stock
   y se suman a ingresos.
6. **Revisa resúmenes y reportes:** filtra por mes y descarga clientes,
   pacientes, productos, servicios y movimientos en CSV compatible con Excel.
   La demo conserva los cambios en el navegador y se restablece desde su botón
   superior; no ofrece respaldo ni sincronización.
7. **Imprime boletas internas distintas:** las atenciones emiten una boleta
   clínica y las ventas de tienda una boleta petshop. Usa **Imprimir / Guardar
   PDF** en el navegador. Ninguno es un comprobante tributario electrónico o
   boleta fiscal.

## Abrir desde el escritorio

1. Descarga o descomprime la carpeta completa `veterinaria-inventario`.
2. Haz doble clic en `index.html` para abrir la versión original, o en
   `demo.html` para abrir la demostración.
3. Para que las gráficas carguen, el navegador necesita internet para obtener
   Chart.js. Los formularios y los datos locales no requieren instalar Node.

Los registros locales se guardan en el almacenamiento del navegador. Si borras
los datos del navegador o cambias de perfil/equipo, no se trasladan solos.
Descarga un respaldo JSON con frecuencia o configura Google Sheets.

## Sincronizar con Google Sheets

La versión original puede usar un Google Sheet como almacenamiento compartido básico.
La hoja se organiza en pestañas **CLIENTES, PACIENTES, SERVICIOS, CATEGORIAS,
PRODUCTOS, ATENCIONES, HOSPITALIZACION, COMPRAS, VENTAS y MOVIMIENTOS**. Los
encabezados describen cada campo y `SERVICIOS` mantiene el catálogo y sus
tarifas. Puedes editar las filas de la hoja; luego usa **Restaurar desde
Sheets** para traer esos cambios a la aplicación. Antes de continuar trabajando
en la app, sincroniza/restaura el respaldo más reciente para no reemplazar
cambios manuales de la hoja. CSV sigue disponible para abrir reportes
directamente en Microsoft Excel; no es una sincronización nativa con
OneDrive/Excel.

1. Crea un Google Sheet dedicado al sistema y copia su ID desde la URL.
2. En `apps-script/Code.gs`, reemplaza `SPREADSHEET_ID` y `ACCESS_KEY`. Usa una
   clave larga, única y que no reutilices.
3. En el Sheet abre **Extensiones → Apps Script**, pega el contenido de
   `apps-script/Code.gs` y guarda.
4. Implementa el proyecto como aplicación web. La URL `/exec` y la clave deben
   colocarse en **Configuración** dentro de la aplicación.
5. Pulsa **Probar conexión**. Después elige **Subir respaldo a Sheets** para
   crear las tablas con los datos locales, o **Restaurar desde Sheets** para
   reemplazarlos por el respaldo que ya esté en la hoja.
6. Repite la configuración en cada dispositivo. Al abrir la app se restaura el
   último respaldo y, una vez sincronizada, cada cambio se guarda localmente y
   se envía a la hoja. Si se detectan cambios concurrentes, restaura primero
   desde Sheets para evitar sobrescribir el respaldo de otro dispositivo.

La sincronización es un respaldo compartido básico, no una plataforma clínica
multiusuario en tiempo real: no hay permisos por rol ni resolución completa de
conflictos. La clave del cliente no equivale a autenticación robusta. No
despliegues el endpoint de acceso público con historias clínicas reales,
diagnósticos o datos personales sensibles. Para uso profesional con pacientes,
primero restringe acceso y privacidad, configura respaldo, y valida los
requisitos legales y contables aplicables. La demo usa datos ficticios.

## Cómo está implementado

- `index.html`, `styles.css` y `app.js`: interfaz y lógica del sistema en el
  navegador, sin un paso de compilación.
- `apps-script/Code.gs`: API de Google Apps Script que crea y sincroniza las
  pestañas del Sheet.
- `demo.html`: entrada independiente a la demo; la demo y la versión original
  usan espacios de almacenamiento separados.

Al publicar en un hosting estático, conserva la carpeta completa y abre
`index.html` o `demo.html` desde su URL. Para abrirlo sin instalar, también
puedes hacer doble clic en los archivos HTML. En modo local, la información
solo vive en ese navegador; Google Sheets es la opción para compartir el mismo
respaldo entre dispositivos.
