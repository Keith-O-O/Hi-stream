# Running HiStream Locally

## Prerequisites

- **Node.js 22+** — https://nodejs.org
- **pnpm 9+** — `npm install -g pnpm`
- **PostgreSQL** running locally (or a cloud DB like Neon/Supabase)

---

## 1. Install dependencies

```bash
pnpm install
```

## 2. Set environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgresql://user:pass@localhost:5432/histream` |
| `SESSION_SECRET` | Any long random string for signing JWTs |

## 3. Create the database schema

```bash
pnpm --filter @workspace/db run push
```

## 4. Start the API server (terminal 1)

```bash
pnpm --filter @workspace/api-server run dev
```

Runs on **http://localhost:8080**

## 5. Start the frontend (terminal 2)

```bash
PORT=3000 pnpm --filter @workspace/histream run dev
```

Runs on **http://localhost:3000** — Vite automatically proxies `/api` → port 8080, so everything works on a single origin.

Open **http://localhost:3000** in your browser.

---

## Notes

- The first time you visit, you'll be prompted to create an account. Everything is stored in your local PostgreSQL database.
- If you want to seed sample content (movies/series/genres), run the SQL from `scripts/seed.sql` against your database, or register and add content via the API.
- There are no Replit-specific runtime requirements — the only external dependencies are Node.js, pnpm, and PostgreSQL.
