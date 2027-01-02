# Blog

A personal blog with an admin panel, a drag-and-drop post editor and its own analytics.

- **Server:** Node, Express 5, PostgreSQL (plain SQL with `pg`)
- **Client:** React, TypeScript, Vite

How everything fits together: [docs/OVERVIEW.md](docs/OVERVIEW.md)

## First start

You need Node 22.18 or newer and Docker Desktop.

1. Copy `.env.example` to `.env` and fill in your own values.
2. Install the packages:
   ```
   npm install
   npm --prefix client install
   ```
3. Start the database:
   ```
   docker compose up -d db
   ```
4. Create your admin account. It asks for a name, email and password:
   ```
   npm run create-admin
   ```

## Every day

```
docker compose up -d db
npm run dev
```

| Address | What it is |
|---|---|
| http://localhost:5180 | the blog |
| http://localhost:5180/admin | the admin panel |
| http://localhost:3000/api/posts | the API |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | server and client, both restart when you save |
| `npm test` | all tests, on temporary databases |
| `npm run create-admin` | create the admin, or set a new password |
| `npm run build` | build the client into `client/dist` |
| `npm start` | run the server, which also serves the built client |
| `docker compose up -d --build` | run everything in Docker at http://localhost:13000 |

## Changing things

- **Name and tagline:** `site.config.json`
- **Colours and fonts:** the variables at the top of `client/src/styles/base.css`
- **Database:** add `data/migrations/002_something.sql`. It runs once, at the next start. Never edit a migration that already ran.

## Before putting it online

For Vercel, follow [docs/VERCEL.md](docs/VERCEL.md). On your own server:

- Set strong, new values for `DB_PASSWORD` and `APP_SECRET`.
- Serve it over HTTPS, behind a proxy such as nginx, Caddy or Cloudflare, and set `TRUST_PROXY=1`.
  Without it, every reader seems to have the same address, which spoils visitor counts and rate limits.
- Back up two things: the database (`docker compose exec db pg_dump -U user123 db123 > backup.sql`) and the `uploads` folder.
