# @electo-couch/backend

Convex **is** the backend (spec §2) — there is no separate API service. Queries,
mutations, actions, crons, the schema, and the Better Auth + Resend component
registrations all live here.

## Region

The deployments are provisioned in **AWS eu-west-1 (Ireland)** and this is
**immutable** — a deployment cannot be moved between regions after creation. If
you ever need to recreate one, pass the region explicitly:

```bash
bunx convex deployment create <ref> --type prod --region aws-eu-west-1
```

## Generated code

`convex/_generated/` **is committed**, per Convex's guidance. That keeps
`apps/web` buildable — and the Cloudflare deploy runnable — without Convex
credentials in the build environment. Regenerate after changing function
signatures or the schema:

```bash
bun run --filter @electo-couch/backend codegen
```

`bun run --filter @electo-couch/backend dev` does it continuously.

## Reference data

The City → Neighborhood vocabulary (spec §8) is seeded, not authored in the app.
`scripts/neighborhood-seed/` harvests it from OpenStreetMap and freezes it into
`data/neighborhoods/`; `seed:load` imports those frozen files into the
deployment:

```bash
bun run --filter @electo-couch/backend seed:build   # only when re-deriving from OSM
bun run --filter @electo-couch/backend seed:load    # after a fresh deployment
```

Everything about the pipeline — the curation files, the attribution, why the
tables key off `slug` rather than the Convex `_id` — is in
[`data/neighborhoods/README.md`](../../data/neighborhoods/README.md).

## Secrets

Convex function secrets (Twilio, Resend, auth provider keys) go in the Convex
dashboard or `bunx convex env set`, never in this repo. The web app's secrets are
a separate set — the whole policy is in the root README.

## Tests

Convex functions are tested in-process with `convex-test` (no deployment
needed):

```bash
bun run --filter @electo-couch/backend test
```
