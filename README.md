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
data/neighborhoods/  frozen City→Neighborhood seed data
```

Turborepo over Bun workspaces. `apps/mobile` (React Native) can be added later
without moving shared code — that is why the shared packages exist this early.

## Getting started

```bash
bun install
cp apps/web/.dev.vars.example apps/web/.dev.vars   # then fill in CONVEX_URL
turbo dev                                          # web on :3000, convex watching
```

## The two deploy targets

Frontend and backend deploy independently; there is nothing else.

```bash
turbo deploy -F web                          # → Cloudflare Workers
bun run --filter @electo-couch/backend deploy  # → Convex (eu-west-1)
```

## Secrets

Nothing secret is ever baked into the SSR build.

- **Convex deployment URL** — not a secret. A plain Worker var (`CONVEX_URL` in
  `apps/web/wrangler.jsonc`), read at request time.
- **Web app secrets** (auth provider keys) — `wrangler secret put <NAME>`,
  runtime-only.
- **Convex function secrets** (Twilio, Resend) — the Convex dashboard or
  `bunx convex env set`.

## Checks

```bash
turbo typecheck
turbo test
bun run lint      # biome check . — lint + format, one pass over the whole repo
bun run format    # biome check --write .
```

A Husky `pre-commit` hook runs Biome over the staged files (via lint-staged),
then `typecheck` and `test`. Biome owns both formatting and linting — there is
no Prettier and no ESLint.
