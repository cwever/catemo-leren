# leren

A small learning environment (LMS) for Catemo: short modules tied to real tasks, points and badges for finishing them, and guided tours. It is a Next.js app (App Router, TypeScript, Tailwind CSS, shadcn/ui, Drizzle, Driver.js).

**Status: skeleton. The app is off by default.** Every route returns 404 unless `LEREN_AAN=1` is set.

## Design in short

- Sign-in is reused from the Catemo auth service. The browser fetches a short-lived JWT with its session cookie; the server verifies it against the JWKS (EdDSA, issuer required). Only `sub` is kept. E-mail, name and other claims are never stored or logged.
- Data lives in its own Postgres schema `leren` (participants, completed steps, point bookings, badges). Modules, rules and badges are defined in code.
- Points are booked once per milestone, only for completed steps, at most 100 per user per day, and the active week counts once per ISO week. Points are worth nothing outside this app.
- Events from Catemo are read through one endpoint with the user's own token (`GET /api/ui/mijn-leerstappen`). If it is unavailable, the check is simply not shown.

Decision record: `docs/architecture/adr/0065-leeromgeving-met-punten-als-eigen-bouwsteen.md` in the parent repository.

## Environment variables

See `.env.example`. Never put a password in an env file; keep database passwords in your Postgres password file.

| Variable | Purpose |
|---|---|
| `LEREN_AAN` | Must be `1` for the app to respond. Anything else gives 404. |
| `LEREN_DATABASE_URL` | Passwordless Postgres URL for the `leren` schema role. |
| `LEREN_JWKS_URL` | JWKS endpoint of the auth service. Required, and must be `https:` unless the host is localhost. |
| `LEREN_JWT_ISSUER` | Expected token issuer. Required: the app fails closed without it. |
| `LEREN_JWT_AUDIENCE` | Expected token audience (auth-v21 uses its own base URL). Required: the app fails closed without it. |
| `NEXT_PUBLIC_AUTH_URL` | Base URL of the auth service, used by the browser to fetch the token. |
| `NEXT_PUBLIC_CATEMO_URL` | Link target for "Open Catemo". |
| `NEXT_PUBLIC_CATEMO_API_URL` | Base URL of the Catemo API for the step check. |

## Run

```sh
npm ci
cp .env.example .env.local   # then adjust; set LEREN_AAN=1 to switch the app on
npm run dev
```

## Test

```sh
npm run typecheck
npm test
npm run lint
npm run build
```

Tests need no database and no network.

## Database migrations

`drizzle/` holds generated SQL (`npm run db:generate`). It is not applied automatically and nothing in this repository applies it.

## Licence

Apache-2.0, see `LICENSE`. Decided by the owner on 2026-11-27. The code lives in this subfolder and is published as a separate public repository through a mirror (`git subtree split`); that mirror does not exist yet.
