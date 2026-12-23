# Tienda Montaro · catálogo, margen y proveedores

Documento interno. No se publica en la web (`docs/` está excluido del despliegue).

## Dónde vive

- Tienda pública: `montaro/index.html` → `https://www.sbmtech.pe/montaro/`
- Datos editables: `montaro/productos.js` (precios, tallas, envíos, feriados, WhatsApp).
- Fotos: `montaro/img/`. Las actuales son de muestra (dataset CC0): no vender con ellas.

## Líneas de catálogo

El catálogo se organiza en tres líneas visibles en el filtro «Línea y precio»:

| Línea | Rango | Rol | Prioridad de compra |
|---|---|---|---|
| Esencial | Hasta S/ 109 | Entrada y rotación | Solo si el margen absoluto alcanza |
| Old money | S/ 110 a 169 | Centro de la marca | La mayor parte del stock |
| Premium | Desde S/ 170 | Abrigos, calzado, conjuntos | Poca cantidad, margen alto |

Regla práctica: una prenda entra al catálogo si deja al menos **S/ 40 después de IGV** o si es un gancho de entrada que se recupera con un conjunto. Las colecciones curadas (`COLECCIONES` en `productos.js`) agrupan Old Money, Oficina y Fin de semana.

## Fórmula de margen

```
Costo total = prendas + envío + empaque + entrega + publicidad + reserva de cambios + comisión de cobro
Margen     = precio de venta − costo total − IGV
```

Con el plan actual (precio S/ 279, costo S/ 193) el margen antes de impuestos es S/ 86 y después del IGV queda entre S/ 43 y S/ 66. Antes de subir precios, validar el 60 % de adelanto: cubre prendas, envío y empaque.

## Proveedores de TikTok Live en Lima

Objetivo: mayoristas que despachen a Huancayo y confirmen tallas el mismo día.

Criterios antes de comprar:

1. Dos proveedores por prenda (si uno se queda sin talla, el pedido sigue).
2. Precio por escrito, con talla, tela y mínimo de compra.
3. Envío a Huancayo confirmado, con agencia y costo.
4. Cambio de prendas falladas en un plazo claro.
5. Factura o boleta para el margen con IGV.
6. Permiso para usar sus fotos y colocar tu etiqueta.

Mensaje modelo para el live o el chat:

> Hola, vendo conjuntos de hombre y mujer en Huancayo. Busco mayorista que despache por agencia y confirme tallas por WhatsApp. ¿Me compartes catálogo, precio por mayor, mínimo y costo de envío?

Preguntas que siempre hay que hacer:

- ¿Desde cuántas prendas surtidas dan precio por mayor?
- ¿Confirman tallas el mismo día?
- ¿Qué agencia usan y cuánto cuesta a Huancayo?
- ¿Cambian prendas falladas?
- ¿Emiten comprobante?

## Pendientes antes de vender de verdad

- [ ] Fotos propias de cada conjunto (4 por producto) y permiso de las personas.
- [ ] WhatsApp exclusivo de la tienda (hoy la tienda usa el número de SBM TECH).
- [ ] Precios y costos reales confirmados con los proveedores.
- [ ] Razón social y RUC con los que se venderá (evaluar con contador).
- [ ] Política de cambios, privacidad y Libro de Reclamaciones propio.
- [ ] Banco de datos de clientes inscrito y hoja de pedidos protegida.
- [ ] Quitar el aviso de «tienda en preparación» (`muestra: false`) cuando todo lo anterior esté listo.

## Ideas de crecimiento

- Ampliar catálogo solo cuando haya fotos reales: prendas nuevas, accesorios y calzado.
- Iniciales bordadas y empaque de regalo como ingreso extra.
- Colecciones por estilo (Old Money, Oficina, Fin de semana) antes de abrir nuevas categorías.
- Medir cada semana: consultas, adelantos pagados, publicidad por venta, cambios de talla y entregas en fecha.
