
# LUCI x LobbyPMS — Starter Kit (SHEL)

Este repo es un **MVP funcional** para tu asistente LUCI integrado con **LobbyPMS**, **Wompi** y **Meta (WhatsApp/IG)**. 
Incluye backend (Express), conectores, webhooks, DDL SQL, plantillas de WhatsApp y un widget JS básico para embeber en WordPress.

> ⚠️ Endpoints reales de LobbyPMS deben confirmarse en su portal `api-docs`. Aquí dejamos **placeholders** listos para cablear.
> ⚠️ Antes de producción, configura variables de entorno y habilita allowlist de IP en LobbyPMS.

## Estructura
```
apps/
  backend/
    src/
      lib/
        lobby.js
        wompi.js
      routes/
        api.js
        webhooks.js
      db/
        schema.sql
    package.json
    .env.example
    server.js
    postman_collection.json
  widget/
    public/
      luci.js
data/
  whatsapp_templates.csv
  addons_sample.csv
README.md
render.yaml
vercel.json
```

## Cómo correr (local)
1. `cd apps/backend`
2. `cp .env.example .env` y completa claves (Lobby, Wompi, Meta, DB).
3. `npm install`
4. `npm start`
5. (Opcional) Servir `apps/widget/public/` desde tu hosting/CDN y pegar el snippet `<script src=".../luci.js">` en WordPress.

## Deploy
- **Render** para backend + Postgres (usa `render.yaml` como referencia).
- **Vercel** si prefieres serverless; este starter usa Express (Render). 
- **WordPress**: pega el snippet del widget para mostrar el chat.

## Postman
Importa `apps/backend/postman_collection.json` y prueba:
- `GET /api/availability`
- `POST /api/quotes`
- `POST /api/payments/wompi/link`
- `POST /api/bookings`
- `POST /api/bookings/:id/addons`
- `PATCH /api/bookings/checkin`
- `POST /api/webhooks/wompi`
- `GET /api/webhooks/meta` (verify)
- `POST /api/webhooks/meta` (mensajes entrantes)


**Nota Render (Node)**: En Render, selecciona **Node** como runtime, rama `main`, y usa:
- Build: `cd apps/backend && npm install`
- Start: `cd apps/backend && npm start`
