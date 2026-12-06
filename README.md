# Content-Managed Web Application

A full-stack website with a public React frontend, an admin CMS, and an Express API backed by MongoDB.

## Requirements

- Node.js 22.x and npm
- MongoDB, local or hosted

## Set Up

Install the frontend and backend dependencies:

```bash
npm ci
npm --prefix backend ci
```

Create `backend/.env` from `backend/.env.example`, then configure at least:

- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — a long, unique secret used to sign authentication tokens

Keep environment files private. Do not put backend secrets in frontend variables; values prefixed with `VITE_` are included in the browser build.

## Run Locally

Start the API and frontend in separate terminals:

```bash
npm run server:dev
npm run dev
```

The frontend is served at `http://localhost:5173`; the API listens on port `5000`. The frontend uses the local API by default. `GET /health` reports API and database readiness.

To initialize example content and create or update the configured administrator, set `DEFAULT_ADMIN_EMAIL` and `DEFAULT_ADMIN_PASSWORD` in `backend/.env`, verify that `MONGO_URI` points to the intended database, then run:

```bash
npm run seed
```

Running the seed command again resets that administrator's password and permissions to the configured values.

## Tests and Build

```bash
npm run lint
npm test
npm --prefix backend test
npm run build
npm run test:e2e
```

The end-to-end command uses the production preview, so build first. To preview it manually:

```bash
npm run preview
```

## Docker

Create `backend/.env` as described above, then start the Compose services:

```bash
docker compose up --build
```

The frontend is available at `http://localhost:8080` and the API at `http://localhost:5000`. Stop the services with `Ctrl+C`.

## Project Layout

- `src/` — public website, admin interface, and frontend services
- `backend/routes/` — API route definitions
- `backend/controllers/` — request handling and content operations
- `backend/models/` — MongoDB data models
- `backend/tests/` — API and backend tests
- `api/` — serverless sitemap and robots endpoints
- `e2e/` — browser smoke tests

The API groups authentication under `/api/auth`, public reads and enquiry submissions under `/api/public`, and protected CMS operations under `/api/admin`. MongoDB stores application records. Image and 3D model storage uses the configured storage providers when available, with local storage or GridFS fallbacks depending on the asset type and configuration.

## Environment and Data

The example environment files document optional settings for site URLs, allowed frontend origins, media storage, bot verification, and error monitoring. Configure only the services you use.
Set `VITE_SITE_URL` in the frontend build environment to generate absolute canonical and social-image URLs. For build-time metadata on current service and project detail routes, also set `PRERENDER_API_URL` to the reachable API base URL ending in `/api`. Static page metadata is generated even when this optional setting is absent.

An optional database export is available with:

```bash
npm --prefix backend run backup
```

The export contains sensitive account and enquiry data, so keep it private. It includes the CMS collections, local uploads, GridFS models, and referenced Cloudinary media/model files. Cloudinary downloads require network access; if one fails, the backup reports an error instead of silently omitting it. Test restore procedures before relying on any backup as a recovery plan.
