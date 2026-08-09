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
app. Refresh and build the frozen flat vocabulary, then load it into Convex:

```bash
bun run seed:refresh
bun run seed:load
```

The app never calls gov.il or OpenStreetMap at runtime. See
[ADR-0005](../../docs/adr/0005-single-tier-location-vocabulary.md) and
[`data/localities/`](../../data/localities/).

## Auth

Better Auth runs here, not in the web app (spec §5): `convex/auth.ts` holds the
server config, `convex/http.ts` mounts its endpoints, and the browser reaches
them through the app's same-origin `/api/auth/*` proxy so the session cookie
stays first-party. Social login only — Facebook, Google, LinkedIn, no
email/password.

Phone verification is the same Better Auth instance's `phoneNumber` plugin over
**Twilio Verify** (`convex/lib/twilio.ts`), and it never signs anybody in: the
app's only route into it is `/phone-number/verify` with `updatePhoneNumber`,
which attaches a verified number to the OAuth session the visitor already has.
That is what moves them from Authenticated to Verified, and the tier is read
from the `phoneNumberVerified` column rather than copied anywhere.

`better-auth` and `@convex-dev/better-auth` are pinned well above the floor spec
§5 sets (`>= 1.4.9` / `>= 0.10.9`). Below it, a Convex adapter date-string bug
wiped verification records — treat a downgrade as a data-loss change.

### Deployment variables

Set with `bunx convex env set <NAME> <value>`:

| Variable | What it is |
| --- | --- |
| `SITE_URL` | The **web app's** origin, e.g. `https://electo-couch-web.workers.dev`. OAuth redirect URIs are built against it. Not this deployment's URL. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth app. |
| `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` | Facebook OAuth app. |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | LinkedIn OAuth app. |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | Twilio account credentials. |
| `TWILIO_VERIFY_SERVICE_SID` | The Verify service OTPs are sent through — **one per deployment**, so dev cannot spend production's quota. |

Each provider's OAuth app needs `${SITE_URL}/api/auth/callback/${provider}`
registered as an authorised redirect URI. Creating the Twilio side from
scratch, including the geo-permission step that silently blocks Israeli
numbers, is [`docs/runbooks/twilio-phone-otp.md`](../../docs/runbooks/twilio-phone-otp.md).

An unset **OAuth** credential is not caught at deploy time — the module has to
stay pushable before its secrets exist. It shows up as a provider button that
fails instantly, and not identically per provider: Facebook refuses with
`CLIENT_ID_AND_SECRET_REQUIRED`, while Google and LinkedIn build an authorize URL
with an empty `client_id` and let the provider reject it.

An unset **Twilio** value is different: it is read from inside a request hook
rather than at push time, so it throws by name on the first attempt to verify a
phone. The visitor sees "we couldn't send that code"; the Convex logs say which
variable is missing.

## Secrets

Convex function secrets (auth provider keys, Twilio, Resend) go in the Convex
dashboard or `bunx convex env set`, never in this repo. The whole policy is in
the root README.

## Tests

Convex functions are tested in-process with `convex-test` (no deployment
needed):

```bash
bun run --filter @electo-couch/backend test
```
