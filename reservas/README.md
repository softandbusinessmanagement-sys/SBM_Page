# SBM Reservas · producto con backend

Motor de reservas para hoteles, lodges, hostales y salones de eventos. Corre 100% en la laptop con **Node.js 20+** y **cero dependencias npm**. Los datos se guardan en `reservas/data/db.json` (se crea solo).

## Iniciar

```bash
node reservas/server.js
```

- Página de reservas (demo): http://127.0.0.1:8787/
- Panel de administración: http://127.0.0.1:8787/admin.html
- Token por defecto: `sbm-admin-2026` (cámbialo antes de usarlo con clientes)
- Puerto: 8787 (se puede cambiar con `PORT=9000 node reservas/server.js`)

También puedes usar `npm run reservas`.

## Qué incluye

- **Portal de reservas:** busca disponibilidad por fechas y huéspedes, lista habitaciones disponibles con tarifa total, registra huésped y genera código `RSV-XXXXX`.
- **Página de pago:** muestra el estado de la reserva, los datos de pago configurados y permite reportar un pago (método + número de operación).
- **Panel admin:** KPIs (reservas, confirmadas, pagos por revisar, ingresos confirmados), tabla de reservas con cambio de estado y editor de tarifas/unidades.
- **API JSON:** lista para conectar una web propia o AppScript.

## Configuración para un hotel real

Copia `config.example.json` a `config.local.json` (ignorado por Git) y cambia:

```json
{
  "hotelName": "Nombre del hotel",
  "adminToken": "un-token-largo-y-privado",
  "demoMode": false,
  "whatsapp": "51999...",
  "publicPayment": {
    "holder": "Razón social del hotel",
    "yape": "999999999",
    "bcp": "0000000000000",
    "cci": "00000000000000000000"
  }
}
```

`publicPayment` aparece en `/pago.html?code=...`. Si lo dejas vacío, la página muestra el aviso de modo demostración. Se puede cambiar el número de habitaciones, nombres, capacidades y descripciones en `data/db.json` o adaptar el backend.

## API

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/health` | Estado del servicio |
| GET | `/api/config` | Nombre del hotel, whatsapp, modo demo y datos de pago públicos |
| GET | `/api/rooms` | Habitaciones y tarifas |
| GET | `/api/availability?checkin=YYYY-MM-DD&checkout=YYYY-MM-DD` | Disponibilidad y totales por noche |
| POST | `/api/reservations` | Crea reserva `{roomId, checkin, checkout, guests, guestName, phone, email, notes}` |
| GET | `/api/reservations/:code` | Estado público de la reserva |
| POST | `/api/reservations/:code/report` | Reporta pago `{method, reference}` |
| GET | `/api/admin/reservations` | Lista reservas (requiere `Authorization: Bearer TOKEN`) |
| POST | `/api/admin/reservations/:code/status` | Cambia estado (`Pendiente`, `Pago reportado`, `Confirmada`, `Cancelada`, `Completada`) |
| POST | `/api/admin/rooms/:id` | Actualiza `rate` y/o `units` |

## Cómo venderlo

**Oferta sugerida:** implementación del sistema para un hotel/lodge mediano:

- Instalación, personalización de marca, habitaciones, tarifas, medios de pago y capacitación: **desde S/ 1,900** (pago 50 % inicio / 50 % entrega).
- Mantenimiento y alojamiento: **desde S/ 150 al mes** (dominio/hosting aparte).
- Integración con su web actual: cotizar según horas.
- Mejora adicional: link de pago con Mercado Pago o Culqi (requiere cuenta del hotel y credenciales; se cotiza aparte).

**A quién venderlo primero:** hoteles y lodges de la lista de `ventas/` (Tuki Llajta, Hotel Andesmar, Hotel Qunu, Hotel Unu, Hostal Orlak, Valle Dorado, JB, Galio, Huaytapallana, Llamita). También salones de eventos que alquilan por fechas.

**Guion corto para WhatsApp:** «Hola, soy Joseph de SBM TECH. Hicimos un sistema de reservas para hoteles: el cliente consulta disponibilidad, reserva y tú lo ves en un panel con estados de pago. Te muestro la demo en 5 minutos por videollamada o en tu oficina, sin compromiso. ¿Te comparto el enlace demo?»

## Límites actuales y siguiente fase

- La base es un JSON local; sirve para demo y hoteles pequeños. Para producción con varios usuarios simultáneos conviene migrar a SQLite/Postgres y desplegar en VPS o Vercel + base de datos.
- Los pagos con Yape/BCP son manuales (el huésped reporta y el hotel confirma). Un link de pago con tarjeta requiere habilitar Mercado Pago/Culqi con credenciales del hotel.
- No se incluyen facturación electrónica ni integración con OTAs (Booking, Airbnb); se cotizan como fase 2.
- El panel usa un token simple; para producción se recomienda login por usuario y HTTPS.

## Prueba rápida de API

```bash
curl "http://127.0.0.1:8787/api/availability?checkin=2027-01-10&checkout=2027-01-12"
curl -X POST http://127.0.0.1:8787/api/reservations -H "Content-Type: application/json" \
  -d '{"roomId":"ejecutiva","checkin":"2027-01-10","checkout":"2027-01-12","guests":2,"guestName":"Prueba","phone":"999888777"}'
curl -H "Authorization: Bearer sbm-admin-2026" http://127.0.0.1:8787/api/admin/reservations
```
