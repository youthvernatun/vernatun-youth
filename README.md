# Vernatun Youth

Monorepo: **Next.js** (`apps/web`), **NestJS** (`apps/api`), **Prisma/PostgreSQL** (`packages/database`).

## Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL
- Redis (BullMQ queues + optional Socket.IO Redis adapter)

### If `P1001: Can't reach database server`

Prisma is trying `DATABASE_URL` (default in `.env.example`: `localhost:5432`). Either:

1. **Docker (simplest for local dev)** — from the repo root:

   ```bash
   docker compose up -d
   ```

   Wait until Postgres is healthy, then run `pnpm db:migrate` or `pnpm db:push`.

2. **System PostgreSQL** — install and start the service (e.g. on Debian/Ubuntu: `sudo apt install postgresql`, `sudo systemctl start postgresql`), create user/database to match `DATABASE_URL`, and ensure the server listens on `localhost:5432`.

3. **Wrong URL** — if Postgres runs elsewhere, set `DATABASE_URL` in root `.env` to the real host, port, user, password, and database name.

## Setup

```bash
pnpm install
pnpm --filter @vernatun/database generate
pnpm --filter @vernatun/database build
```

The API imports `@vernatun/database`, which publishes compiled output from `packages/database/dist`. `pnpm dev` and `pnpm --filter @vernatun/api build` run that build automatically; if you ever see missing `@vernatun/database` or empty `PrismaService` types, run the `build` line above.

### Environment variables

1. **Repository root** — copy [.env.example](.env.example) to **`.env`** at the repo root (next to the root `package.json`).  
   `pnpm db:migrate` and `pnpm db:push` load this file automatically (via `dotenv-cli` in `packages/database`).

2. **API** — Nest loads **both** the repo root `.env` and `apps/api/.env` (if present; later files override). You can keep a single root `.env` or copy vars into `apps/api/.env`. Minimum:

   - `DATABASE_URL`
   - `JWT_SECRET`
   - `WEB_ORIGIN` (must match the web app origin for CORS)
   - Redis host/port for BullMQ

3. **Web** — create `apps/web/.env.local`:

   - `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:4000`)
   - `NEXT_PUBLIC_WS_URL` (same origin as the API for Socket.IO unless you terminate TLS separately)

Apply schema (requires root `.env` with `DATABASE_URL`):

```bash
pnpm db:migrate
# or during early prototyping:
pnpm db:push
```

## Run

From the repo root (starts Postgres/Redis if Docker is available, runs the app, opens your browser):

```bash
pnpm start
```

Same thing via the helper:

```bash
pnpm helper start
```

### Open on your phone (same Wi‑Fi)

`localhost` on a phone means the phone itself, not your computer. After the changes below:

1. Find your computer’s LAN IP (e.g. `192.168.1.42`).
2. Restart dev: `pnpm dev` (web listens on `0.0.0.0`).
3. On the phone, open `http://<LAN-IP>:3000` (not `localhost`).
4. Keep `NEXT_PUBLIC_API_URL=http://localhost:4000` in `apps/web/.env.local` — the app rewrites `localhost` to your phone’s current host automatically.

API CORS in development also allows private-network origins (`192.168.*`, `10.*`, etc.).

Manual dev servers (no auto-open):

```bash
pnpm dev
```

Or per app:

```bash
pnpm --filter @vernatun/api dev
pnpm --filter @vernatun/web dev
```

## Roles

- The **first registered user** becomes `ADMIN`.
- Optionally set `BOOTSTRAP_ADMIN_EMAIL` so that exact email always receives `ADMIN` on registration.
- New accounts must verify email before they can sign in.

## Object storage

Profile photos, chat files, and voice messages use **S3-compatible** presigned uploads. Configure `S3_*` variables on the API. Without them, `/uploads/presign` returns `503` with a clear message.

## Socket.IO scale-out

Set `SOCKET_IO_REDIS_ADAPTER=true` to use the Redis adapter (same Redis as BullMQ is fine).

## Deploy via GitHub

Full-stack hosting (not GitHub Pages alone): see **[docs/deploy-github-hy.md](docs/deploy-github-hy.md)** (Armenian step-by-step — Vercel for web, Railway/Render for API, Neon/Supabase for Postgres).

## Build (CI)

```bash
pnpm build
```

GitHub Actions runs the same build on push/PR (see `.github/workflows/ci.yml`).

`@vernatun/database` runs `prisma generate` as part of its build so the API can compile against the client.

## Owner Helper Commands

Use the built-in helper from the repo root:

```bash
pnpm helper help
```

Common commands:

- `pnpm helper run` - run web + api
- `pnpm helper run:api` - run only api
- `pnpm helper run:web` - run only web
- `pnpm helper studio` - open Prisma Studio with root `.env`
- `pnpm prismastudio` - open Prisma Studio directly
- `pnpm helper users` - list all users with emails and roles
- `pnpm helper admins` - list admin accounts
