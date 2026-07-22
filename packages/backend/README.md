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

The Location vocabulary (spec §8) is seeded at build time, not authored in the
app. The pipeline, its scripts and the `Location` table are being rebuilt against
the flat gov.il locality list — see
[ADR-0005](../../docs/adr/0005-single-tier-location-vocabulary.md) and
[`data/localities/`](../../data/localities/). Nothing here reads or writes the
vocabulary until ITA-21 lands.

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
