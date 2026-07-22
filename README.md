# electo-couch

A free, CouchSurfing-style web app connecting Israelis flying in for the
27 Oct 2026 Knesset election with locals offering a place to crash.

The build-ready spec is [`docs/spec/v0-build-ready-spec.md`](docs/spec/v0-build-ready-spec.md);
the ubiquitous language is [`CONTEXT.md`](CONTEXT.md). Decisions are in
[`docs/adr/`](docs/adr/) — this repo synthesizes them, it does not re-argue them.

## Layout

```
apps/web/            TanStack Start SSR app → Cloudflare Workers
packages/backend/    Convex — the backend. No separate API service.
packages/ui/         shadcn/ui components, owned in-repo + Tailwind theme
packages/i18n/       i18next config, he/en catalogs, RTL helpers
packages/types/      shared domain types (web + backend + future mobile)
packages/config/     shared tsconfig, tailwind base
data/localities/     frozen Location seed data (gov.il locality vocabulary)
```

Turborepo over Bun workspaces. `apps/mobile` (React Native) can be added later
without moving shared code — that is why the shared packages exist this early.

## Getting started

```bash
bun install
cp apps/web/.dev.vars.example apps/web/.dev.vars   # then fill in CONVEX_URL
bun run dev                                        # web on :3000, convex watching
```

**Bun is the package manager and script runner — never npm** (`npm install` would
write a `package-lock.json` next to `bun.lock` and choke on the `workspace:*`
deps).

**But never pass `--bun`.** Bun is also a Node-replacement *runtime*, and that
part is not usable here. `bun run dev` resolves the `vite` binary and its
`#!/usr/bin/env node` shebang hands the dev server to Node — which is what you
want, and happens automatically. Forcing Bun's runtime instead
(`bun --bun vite dev`, `bun run --bun dev`, or `[run] bun = true` in a
`bunfig.toml`) makes the dev server **hang silently**: it never binds the port,
never prints the ready banner, and never errors. The cause is visible in its
output — `ws.WebSocket 'upgrade' event is not implemented in bun` — Vite and
`@cloudflare/vite-plugin` need Node APIs that Bun's compat layer lacks.

Bun as the test runner is fine; `bun run test` is the supported path.

## The two deploy targets

Frontend and backend deploy independently; there is nothing else.

```bash
bun run deploy                                 # → Cloudflare Workers (turbo deploy -F web)
bun run --filter @electo-couch/backend deploy  # → Convex (eu-west-1)
```

## Secrets

Nothing secret is ever baked into the SSR build.

- **Convex deployment URL** — not a secret. A plain Worker var (`CONVEX_URL` in
  `apps/web/wrangler.jsonc`), read at request time.
- **Convex function secrets** (auth provider keys, Twilio, Resend) — the Convex
  dashboard or `bunx convex env set`. See
  [`packages/backend/README.md`](packages/backend/README.md#auth).
- **Web app secrets** — none today, and by design. Better Auth runs *inside*
  Convex, so the OAuth client secrets never reach the Worker; the app only
  proxies `/api/auth/*` through to the deployment. If that ever changes, the
  mechanism is `wrangler secret put <NAME>`, runtime-only.

## Checks

```bash
bun run typecheck
bun run test
bun run lint      # biome check . — lint + format, one pass over the whole repo
bun run format    # biome check --write .
```

A Husky `pre-commit` hook runs Biome over the staged files (via lint-staged),
then `typecheck` and `test`. Biome owns both formatting and linting — there is
no Prettier and no ESLint.
