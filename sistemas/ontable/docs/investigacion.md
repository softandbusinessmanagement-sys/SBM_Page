# Investigacion: obligaciones contables y tributarias en Peru

> Fuente principal: SUNAT (sunat.gob.pe, cpe.sunat.gob.pe, emprender.sunat.gob.pe) y
> guias de regimenes tributarios 2024-2025. Valores de referencia; la UIT cambia cada
> anio y el calendario de vencimientos se publica por periodo.

## 1. Regimenes tributarios y que exige cada uno

| Regimen | Limite de ingresos | Impuesto mensual | Impuesto a la renta | Comprobantes | Libros |
|---|---|---|---|---|---|
| NRUS (Nuevo RUS) | hasta S/ 96,000 anuales (15 UIT) | 1% de ingresos netos + 0.5% de activos fijos | Incluido en el pago mensual | Solo boletas de venta | Sin libros contables |
| RER | hasta 525 UIT anuales | IGV mensual | 1.5% de ingresos netos (pago mensual); 3% renta neta al cierre | Boletas y facturas | Registro de Compras (8.1) y Registro de Ventas (14.1) |
| MYPE Tributario | hasta 1,700 UIT | IGV mensual | Pago a cuenta 1%; anual 10% hasta 15 UIT de renta neta, 29.5% el exceso | Boletas y facturas | Libros segun ingresos: hasta 300 UIT con registros simplificados (diario formato simplificado, ventas, compras); a mas ingresos, libros completos |
| Regimen General | sin limite | IGV mensual | Pago a cuenta 1%; anual 29.5% de renta neta | Boletas y facturas | Libros completos: diario, mayor, inventarios y balances, registros de ventas y compras, registro de costos |

Datos clave:
- IGV: 18% (16% IGV + 2% IPM). Exportaciones: tasa 0%. Hay operaciones exoneradas e inafectas.
- La declaracion mensual se hace con el Formulario Virtual 621 (IGV - renta mensual),
  con vencimiento entre el dia 12 y 18 del mes siguiente segun el ultimo digito del
  RUC (y segun condiciones como Buenos Contribuyentes).
- La renta anual se declara con el PJ (empresas) o naturalezas correspondientes en marzo-abril.
- Si hay trabajadores: planilla (PDT 601) y EsSalud; pensiones.
- Desde 2023-2026 SUNAT amplio la emision de comprobantes electronicos a todos los
  regimenes y empuja los Libros Electronicos (PLE/SLE): el registro de ventas y
  compras se presenta como archivo de texto separado por pipes con estructura fija.

## 2. Que documentos contables debe conservar una empresa

- Ventas: facturas, boletas, notas de credito y debito electronicas (con su CDR),
  tickets de maquina registradora.
- Compras: facturas electronicas del proveedor (sustentan el credito fiscal del IGV
  y el costo para renta), guias de remision, constancias de detraccion/retencion
  cuando aplica.
- Anexos: contratos, planilla, estados de cuenta bancarios (las cuentas de banco son
  fuente de fiscalizacion), licencias municipales.

## 3. El problema central (empresario <-> contador)

1. **La informacion nace desordenada.** El empresario vende con boletas sueltas,
   WhatsApp, Excel sin estructura o no registra nada; el contador recibe una caja de
   comprobantes a fin de mes y tiene que re-digitar todo a mano.
2. **Doble digitacion y errores.** Lo que el empresario anota en su Excel nunca
   coincide con lo que el software del contador necesita (ruc del cliente, tipo de
   comprobante, base imponible vs total con IGV).
3. **Formatos de SUNAT inaccesibles.** El PLE/SLE es un txt con estructura rigida:
   sin herramientas, un micro empresario no puede generarlo y el contador paga o usa
   software caro para eso.
4. **Plazos y multas.** Vencimientos distintos por digito de RUC cada mes; si el
   comprobante llega tarde al contador, se pierde el credito fiscal o se declara tarde.
5. **Costo asimetrico.** Un ERP completo es caro para micros; el contador atiende 20+
   clientes manualmente. Nadie tiene una capa intermedia simple.
6. **Decision de regimen a ciegas.** Muchos micros permanecen en NRUS sin saber que
   no pueden emitir facturas y pierden clientes empresa, o pagan mas de lo necesario.

**Punto de inflexion:** el dato tributario deberia capturarse UNA sola vez, en el
momento de la venta o compra, ya estructurado para los dos mundos: el empresario ve
cuanto vende y cuanto debe; el contador recibe los libros listos (PLE + CSV + resumen
621) sin re-digitar.

## 4. Solucion planteada: OnTable

Sistema local-first de gestion de ventas y compras con vista doble:

- **Para el empresario:** registrar venta/compra con importe total (la app calcula
  base e IGV), numeracion automatica por serie, panel con IGV por pagar y renta
  mensual estimada, aviso de vencimiento.
- **Para el contador:** espacios de trabajo multiples (una empresa por cliente),
  exportacion de Registro de Ventas (PLE 14.1) y Registro de Compras (PLE 8.1) en
  formato txt pipe, CSV para Excel y resumen de datos del FV 621.
- **Para ambos:** respaldo/importacion JSON, cero instalacion (abrir index.html),
  una sola fuente de verdad.

Limitaciones declaradas de esta version base: los archivos PLE son orientativos y
deben validarse contra la estructura oficial vigente antes de subirse a SUNAT-SOL
(caratula y nombre de archivo incluidos); no emite CDR (no es un proveedor CPE);
no incluye planilla ni detracciones/retenciones.
