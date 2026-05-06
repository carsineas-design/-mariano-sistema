# Mariano Sistema - Gestion de Clientes y Cuotas

Aplicacion full-stack para administrar clientes con financiamiento por cuotas mensuales.

## Stack

- **Backend:** Node.js + Express + PostgreSQL (`pg`)
- **Frontend:** React + Vite + TailwindCSS + React Router + lucide-react

## Estructura

```
.
├── backend/      API REST en Express
└── frontend/     SPA en React + Vite
```

## Esquema de base de datos

Dos tablas: `clients` (la que pediste) y `payments` (necesaria para calcular el `estado` de forma real). Ver `backend/schema.sql`.

## Funcionalidades

- Alta, edicion, listado y eliminacion de clientes
- Calculo automatico del cronograma de cuotas a partir de `fecha_pago_base` y `numero_cuotas` (default 24)
- Registro y anulacion de pagos por cuota
- **Aplicacion automatica de mora** (tasa mensual configurable, prorrateada por dia)
- Estado calculado dinamicamente: **al_dia**, **atrasado**, **finalizado**, y por cuota: **por_vencer**, **vencida**, **pagada**, **pendiente**
- **Centro de cobranza WhatsApp** con mensajes que escalan segun los dias de atraso:
  - **T1** (3-1 dias antes): recordatorio amable
  - **T2** (vence hoy): aviso urgente
  - **T3** (1-3 dias atrasado): firme + mora
  - **T4** (4-15 dias): aviso firme + clausula contractual
  - **T5** (16+ dias): aviso legal + procedimiento de quiebra de acreedores
- **Generacion de contrato imprimible/PDF** con cronograma de cuotas obligatorias, clausulas de mora, caducidad de plazos, autorizacion de WhatsApp y procedimiento legal/quiebra
- Dashboard con KPIs (cartera, mora acumulada, clientes atrasados)
- Buscador por nombre, cedula o telefono

## WhatsApp - como funciona

El sistema **no envia mensajes automaticos** (eso requeriria una cuenta WhatsApp Business API o Twilio con costos asociados). En su lugar, genera enlaces `wa.me` con el mensaje pre-escrito para cada cuota; al hacer clic se abre WhatsApp Web/movil listo para enviar. Esto permite operar sin costos y manteniendo control humano sobre cada envio.

Si en el futuro queres envios programados automaticos, se puede integrar Twilio o WhatsApp Cloud API agregando un servicio que consuma `GET /api/clients/recordatorios/pendientes`.

## Puesta en marcha

### 1. Base de datos

Crea la base de datos en PostgreSQL:

```bash
createdb mariano
```

### 2. Backend

```bash
cd backend
cp .env.example .env       # ajusta DATABASE_URL si hace falta
npm install
npm run init-db            # crea las tablas
npm run dev                # arranca en http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                # arranca en http://localhost:5173
```

El frontend hace proxy de `/api` hacia el backend automaticamente.

## Endpoints principales

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/clients` | Lista clientes con resumen |
| GET | `/api/clients/:id` | Detalle + cronograma de cuotas |
| POST | `/api/clients` | Crear cliente |
| PUT | `/api/clients/:id` | Actualizar cliente |
| DELETE | `/api/clients/:id` | Eliminar cliente |
| POST | `/api/clients/:id/payments` | Registrar pago de cuota |
| DELETE | `/api/clients/:id/payments/:paymentId` | Anular pago |
