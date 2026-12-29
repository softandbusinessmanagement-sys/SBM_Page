# SBM Carta · carta digital con pedidos por mesa

Segundo producto con backend local para restaurantes, pollerías, cafeterías y cafés. Node.js 20+, sin dependencias npm. Datos en `carta/data/db.json`.

## Iniciar

```bash
node carta/server.js
```

- Carta pública: http://127.0.0.1:8788/ (también `/mesa/1`, `/mesa/2`, …)
- Panel de cocina: http://127.0.0.1:8788/admin.html
- Token demo: `sbm-carta-2026` (cambiar en `carta/config.local.json`)
- Puerto: 8788 (se puede cambiar con `PORT=9000`)

## Qué incluye

- **Carta pública:** categorías, platos con descripción y precio, carrito, selector de mesa, nombre del cliente y nota para cocina.
- **Pedido por mesa:** el cliente arma su pedido y recibe un código `PED-XXXXX`; el panel muestra mesa, platos, total, hora y estado.
- **Panel de cocina:** pedidos con estados (`Recibido`, `En preparación`, `Listo`, `Entregado`, `Cancelado`), KPIs y venta registrada.
- **Editor de carta:** cambiar precio/nombre, ocultar platos agotados y agregar platos nuevos sin tocar código.
- **QR por mesa:** usa la URL `/mesa/1`, `/mesa/2`, … y genera un QR con cualquier generador; puedes imprimirlo o pegarlo en la mesa.
- **Botón de WhatsApp:** el cliente puede enviar el resumen del pedido al WhatsApp del restaurante.

## Configuración para un cliente real

Copia `config.example.json` a `config.local.json` (ignorado por Git):

```json
{
  "restaurantName": "Nombre del restaurante",
  "address": "Dirección",
  "hours": "Horario de atención",
  "whatsapp": "51999999999",
  "adminToken": "token-largo-privado",
  "tables": 12
}
```

## Cómo venderlo

- **Implementación:** desde **S/ 1,200** (carta, hasta 30 platos, QR por mesa, panel de cocina, capacitación).
- **Mantenimiento:** desde **S/ 100 al mes** (alojamiento/dominio aparte).
- **Extras:** más de 30 platos, fotos de platos, pedidos con Yape/Plin o link de pago, multi-sede y reportes de ventas por día.
- **Cliente ideal:** restaurantes y cafés con carta impresa desactualizada, varios mozos y pedidos por WhatsApp. Prospectos en `ventas/` (Hacienda Marro, El Chili Negro, Azotea 18, restaurantes de Huancayo).

**Guion corto:** «Hola, soy Joseph de SBM TECH. Hicimos una carta digital con pedidos por mesa: el cliente escanea un QR, arma su pedido y a ti te llega al panel de cocina con mesa y total. Te muestro la demo en 5 minutos, sin compromiso.»

## API

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/health` | Estado |
| GET | `/api/menu` | Configuración pública, categorías y platos disponibles |
| POST | `/api/orders` | Crea pedido `{table, customerName, notes, items:[{productId, qty}]}` |
| GET | `/api/orders/:code` | Estado público del pedido |
| GET | `/api/admin/data` | Pedidos, platos y configuración (Bearer token) |
| POST | `/api/admin/orders/:code/status` | Cambia estado del pedido |
| POST | `/api/admin/products` | Agrega plato |
| POST | `/api/admin/products/:id` | Edita plato (`name`, `price`, `description`, `category`, `available`) |
| POST | `/api/admin/config` | Cambia configuración en memoria (persistir en `config.local.json`) |

## Fase 2 sugerida

- Base SQLite/Postgres y despliegue en VPS o Vercel + base de datos para producción.
- Fotos de platos, impresión de comanda y WhatsApp API para avisar al cliente.
- Cobro en línea (Yape/Plin o Mercado Pago/Culqi) con confirmación automática.
- Panel de ventas por día, mesero y método de pago.
