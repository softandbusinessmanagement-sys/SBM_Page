# Centro de ventas interno · SBM TECH

**Carpeta:** `ventas/` (excluida de Vercel por `.vercelignore`; es herramienta de uso interno en la laptop)
**Archivos:** `ventas/index.html`, `ventas/ventas.css`, `ventas/ventas.js`

## Qué hace

- **Prospectos (CRM local):** 16 negocios locales de Huancayo y alrededores precargados con datos públicos de sus webs (hoteles, lodges, salones de eventos y restaurantes). Guarda estados, oferta sugerida, siguiente acción y notas en `localStorage`. Exporta CSV y permite agregar, editar, borrar y restaurar.
- **Propuesta:** genera una propuesta comercial imprimible (o guardar como PDF desde el navegador) y un mensaje de WhatsApp con el paquete, precio, validez y condiciones. Usa los mismos paquetes publicados en `anuncios.html` y `servicios.html`.
- **Guiones:** 8 mensajes listos para copiar (primer contacto sin precio, seguimiento, respuesta de precio, garantía de ventas, objeción, cierre, oferta de lanzamiento y pedir referidos).
- **Plan 14 días:** checklist interactiva con avance guardado para cerrar los primeros clientes.

## Cómo abrirlo

Desde la raíz del proyecto:

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000/ventas/` en el navegador. Los datos quedan guardados en ese navegador; si cambias de equipo o navegador, exporta el CSV antes.

## Cómo usarlo hoy (orden recomendado)

1. Abre **Prospectos** y elige 5 negocios con teléfono/WhatsApp verificado.
2. Para cada uno, usa el botón **WhatsApp**: abre el chat con el guion de primer contacto personalizado.
3. Cuando respondan, cambia el estado a **Contactado** o **Interesado** y registra el siguiente paso.
4. En **Propuesta**, elige el prospecto, ajusta el paquete/precio si hace falta, genera la propuesta, descárgala en PDF y envía el resumen por WhatsApp.
5. Marca el **Plan 14 días** cada vez que completes una tarea.

## Notas importantes

- Los teléfonos, correos y webs iniciales provienen de páginas públicas de cada negocio visitadas el 28/12/2026; **verifícalos antes de contactar** y respeta la decisión del negocio si pide no recibir mensajes. No hacer envíos masivos.
- La oferta de lanzamiento (3 primeros clientes a S/ 250 por el Arranque) está propuesta en la web; si Joseph decide cambiarla, actualizar `anuncios.html` y la constante `OFERTAS` en `ventas.js`.
- Las condiciones comerciales están pendientes de revisión legal; la propuesta indica que el contrato final se entrega por escrito.
- No se guardan contraseñas ni datos bancarios en esta herramienta.

## Página de cobro

- URL para enviar al cliente: `https://www.sbmtech.pe/pago.html?concepto=Paquete%20Arranque&monto=350`
- Muestra Yape, cuenta BCP soles y CCI interbancario de SBM TECH, con botones para copiar y envío del comprobante por WhatsApp.
- La página tiene `noindex` y está enlazada desde servicios, pero puede compartirse directo por WhatsApp.

## Producto SBM Reservas

- Código: `reservas/` (backend Node.js sin dependencias; ver `reservas/README.md`).
- Se ejecuta con `npm run reservas` o `node reservas/server.js` → http://127.0.0.1:8787/
- Token admin demo: `sbm-admin-2026` (cambiar en `reservas/config.local.json`).
- Oferta sugerida a hoteles/lodges: implementación desde S/ 1,900 + mantenimiento desde S/ 150/mes.

## Producto SBM Carta

- Código: `carta/` (backend Node.js sin dependencias; ver `carta/README.md`).
- Se ejecuta con `npm run carta` o `node carta/server.js` → http://127.0.0.1:8788/
- Token admin demo: `sbm-carta-2026` (cambiar en `carta/config.local.json`).
- Oferta sugerida a restaurantes/cafés: implementación desde S/ 1,200 + mantenimiento desde S/ 100/mes.
