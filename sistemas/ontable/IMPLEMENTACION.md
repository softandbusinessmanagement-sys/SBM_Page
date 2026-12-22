# Guia de implementacion de OnTable, empresa por empresa

Este documento responde las dos preguntas practicas que aparecen cuando se
pasa del demo al uso real: **como instalar el sistema en cada empresa** y
**como migrar la informacion que ya tiene** (sobre todo la lista de productos
en Excel) sin perder nada ni duplicar trabajo.

---

## 1. Que se instala en cada empresa

OnTable no necesita servidores. Cada empresa recibe lo mismo, personalizado
solo en dos cosas: los datos de su empresa (RUC, regimen) y sus productos.

El paquete minimo es:

- el dashboard compilado (`dashboard/dist/`), que es una carpeta con archivos
  estaticos, o el codigo fuente si se le da soporte continuo;
- la plantilla Excel (`ontable-plantilla.xlsx`) que el sistema mismo genera;
- una sesion de configuracion inicial (30-60 minutos con el cliente).

### Como entregarlo, segun el tipo de cliente

| Cliente | Entrega | Por que |
|---|---|---|
| Micro empresa, un solo punto | Carpeta `dist/` en la computadora + acceso directo al `index.html` via `npx serve dist` o un servidor local simple | Cero costo, funciona sin internet |
| Negocio con 2-3 personas | Lo mismo, con el respaldo JSON como rutina diaria de cierre | Los datos viven por navegador: cada persona ve lo suyo hasta que exista sincronizacion |
| Contador con varios clientes | Una instalacion por computadora y una empresa por cliente dentro del sistema | El selector de empresas ya esta hecho para eso |
| Cliente que quiere acceso remoto | `dist/` en un hosting estatico gratuito (Netlify, Cloudflare Pages, GitHub Pages) | Cada navegador guarda su propia base; el respaldo viaja por archivo |

Regla practica: mientras el sistema guarda todo en el navegador, el respaldo
JSON exportado al final del dia **es la base de datos**. Hay que tratarlo asi.

### Sesion de configuracion inicial (checklist)

1. Crear la empresa: razon social, RUC de 11 digitos, regimen tributario
   (preguntar la constancia de inscripcion si hay duda; el regimen cambia el
   calculo de la renta mensual).
2. Definir series de comprobantes (F001, B001) y desde que numero arrancan.
3. Crear las categorias de productos con el cliente a la vista de su negocio.
4. Migrar la lista de productos (seccion 2 de esta guia).
5. Registrar 2-3 ventas de prueba con productos ligados, verificar que el
   stock baja, anular una y verificar que el stock vuelve.
6. Exportar el primer respaldo JSON y dejarlo en una carpeta del cliente.
7. Acordar la rutina: respaldo al cierre de cada dia, archivo del mes para el
   contador.

---

## 2. Migrar la base de productos desde Excel

El caso tipico: el cliente ya lleva su inventario en una planilla (o en un
cuaderno que pasamos a planilla con el). El sistema no espera que digitemos
producto por producto: la hoja PRODUCTOS de la plantilla existe para eso.

### Paso a paso

1. En la seccion **Excel**, descargar la plantilla (.xlsx). Trae 5 hojas:
   VENTAS, COMPRAS, GASTOS, PRODUCTOS y CATEGORIAS.
2. En la hoja **CATEGORIAS**, una por fila.
3. En la hoja **PRODUCTOS**, una fila por producto:

   | codigo | nombre | categoria | precioCompra | precioVenta | stock | stockMinimo |
   |---|---|---|---|---|---|---|
   | P-0001 | Taladro 650W | Ferreteria | 120 | 185 | 25 | 5 |

4. Subir el archivo con "Importar desde Excel". El sistema reporta cuantos
   productos creo y cuantos actualizo.

### Como funciona la fusion (importante para actualizaciones)

La llave es el **codigo** del producto, sin distinguir mayusculas:

- el codigo **no existe** en el sistema -> se crea el producto;
- el codigo **ya existe** -> se actualizan nombre, categoria y precios, y
  **el stock de la hoja reemplaza el stock del sistema** (se asume que es el
  conteo fisico real del cliente);
- si la hoja **no trae stock** en esa fila (columna vacia) -> se conserva el
  stock que ya tenia el sistema;
- si la hoja **no trae stockMinimo** -> se conserva el minimo ya configurado.

Esto permite usar el mismo mecanismo para dos momentos distintos:

- **Migracion inicial:** el sistema esta vacio, todo se crea.
- **Actualizacion periodica:** el cliente sigue llevando su planilla paralela
  y cada semana/cada mes se reimporta; los precios se refrescan y el stock se
  corrige con el conteo fisico. Las ventas y compras ya registradas no se
  tocan.

### Reglas para preparar el Excel del cliente

- No dejar filas sin codigo: se ignoran (y conviene avisarle al cliente
  cuales, porque suelen ser "varios" o productos sin identificar).
- Si el cliente no tenia precios separados de compra/venta, dejar 0 y
  completarlos con el en la sesion inicial; el inventario valorizado sale de
  esos numeros.
- Las categorias que vengan escritas distinto ("ferreteria" vs "Ferreteria")
  no se unen solas: normalizarlas en la hoja CATEGORIAS y usar el mismo texto
  en PRODUCTOS.

---

## 3. Como actualizar una instalacion existente

El sistema guarda los datos en el navegador (localStorage), **no** dentro de
la carpeta del programa. Por eso actualizar el software es reemplazar archivos
y no toca los datos:

1. Exportar respaldo JSON desde Configuracion (por costumbre, aunque la
   actualizacion no lo deba afectar).
2. Reemplazar la carpeta `dist/` (o `git pull` + `npm run build` si se
   administra con el repositorio).
3. Recargar el navegador. Los datos, la empresa y los productos siguen ahi.

Si el cliente cambia de computadora o se le murio el navegador: instalar el
sistema en la nueva maquina y usar "Importar respaldo". Vuelve todo: empresas,
ventas, compras, gastos, productos y categorias.

---

## 4. Limites de esta etapa (y que viene)

- Cada navegador tiene su propia base: dos cajeros no comparten stock en
  tiempo real. La ruta para resolverlo ya esta preparada (el adaptador de
  datos de `store.js`); cuando el cliente lo pida, se conecta Google Sheets o
  un backend y la interfaz no cambia.
- El inventario es promedio simple, no Kardex por lote ni series; si el
  cliente necesita trazabilidad por unidad (electrodomesticos, por ejemplo),
  es una mejora a pedir.
- La cantidad de ventas y compras es de un producto por registro: un
  comprobante con 5 productos distintos se registra como 5 movimientos o como
  uno solo sin ligar a producto (sin movimiento de stock). Un carrito con
  multiples lineas es la mejora natural siguiente.

## 5. Como pedir mejoras

Cada mejora nueva parte de lo mismo: un caso concreto del cliente ("cuando
vendo a credito no se donde registrarlo"). Lo que pida el cliente se traduce
en (a) datos nuevos en la capa de `store.js`, (b) logica en `lib/` si hay
calculo de por medio, (c) una seccion o campo en la interfaz. Ese orden hace
que las mejoras no rompan lo que ya funciona, y es la misma estructura que
usa el codigo hoy.
