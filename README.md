# Halasco Backend API

Standalone Express + MySQL backend for the pest-control frontend.

## Run locally

```bash
cd backend
npm install
cp .env.example .env
npm run db:setup
npm run db:seed
npm run dev
```

Default API URL: `http://localhost:5050`

Swagger docs:

- UI: `http://localhost:5050/api/docs`
- OpenAPI JSON: `http://localhost:5050/api/openapi.json`

## Environment

Configure these values in `backend/.env`:

- `PORT`
- `JWT_SECRET`
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

For TiDB Cloud, also set:

- `DB_SSL=true`
- `DB_SSL_REJECT_UNAUTHORIZED=true`
- `DB_SSL_MIN_VERSION=TLSv1.2`

If connection fails with access denied, add your machine IP in TiDB Cloud Trusted Sources.

## Demo credentials

- Admin: `admin@halasco.com` / `admin123`
- Technician: `muhammad.imran@halasco.com` / `tech123`
- Client Admin: `client@acme.com` / `client123`
- Client Viewer: `viewer@acme.com` / `viewer123`

## API endpoints

- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET|POST|PATCH /api/clients`
- `GET|POST|PATCH /api/sites`
- `GET|POST|PATCH /api/buildings`
- `GET /api/floors`
- `GET|POST|PATCH|DELETE /api/traps`
- `POST /api/traps/:id/qr`
- `GET|POST|PATCH /api/inspections`
- `GET|POST|PATCH /api/tasks`
- `GET|PUT /api/floor-plans`
- `GET|POST /api/users`
- `GET /api/reports/summary`

Send authenticated requests with:

```text
Authorization: Bearer <token>
```

## Verify TiDB connection

```bash
cd backend
npm run db:test
```
