# Better Auth phone-number plugin: linking a phone credential onto an already-OAuth'd user

**Status:** research, answers Linear ITA-17. If adopted, fold the "recommended implementation" section into the auth setup and, if it changes the provider decision, update `docs/research/auth-provider-comparison.md`'s Caveats section (it currently flags this as unverified).
**Date:** 2026-07-20

## Answer, up front

**Supported, out of the box, natively — no workaround needed.** Better Auth's `phoneNumber` plugin has a first-class `updatePhoneNumber: true` flag on its `/phone-number/verify` endpoint that is explicitly documented and tested for exactly this scenario: *"Already logged-in users can change their phone number to a new one."*[^docs-update] It works for a user whose session was established via **any** sign-in method — social OAuth, credentials, or phone — because Better Auth's session table only ever references `userId`; it has no dependency on which `account` row (i.e. which provider) authenticated that session.[^schema] The phone plugin doesn't create a second `account` row for the phone credential at all — it writes `phoneNumber`/`phoneNumberVerified` directly as columns on the existing `user` row via `session.user.id`, so there is no "second account" to accidentally create and no merge/link step required.[^routes-src]

This directly resolves the open caveat flagged in `docs/research/auth-provider-comparison.md`: *"Confirm Better Auth's phone-plugin account-linking behavior... this research did not find explicit official documentation."* That documentation exists; it just isn't under an "account linking" heading — it's under "Update Phone Number" in the plugin's own docs page, which is easy to miss if you're specifically hunting for "linking" terminology.

## The API/flow (question 2)

**Client-side**, two calls, same shape as the "first phone verification" flow but with one extra flag:

```ts
import { authClient } from "@/lib/auth-client";

// 1. Send OTP to the new number (user must already have an active session — e.g. an OAuth session)
await authClient.phoneNumber.sendOtp({
  phoneNumber: "+972501234567",
});

// 2. Verify with updatePhoneNumber: true — this is what tells the plugin
//    "attach this number to my CURRENT session's user" instead of
//    "sign in/sign up as the user who owns this number"
const result = await authClient.phoneNumber.verify({
  phoneNumber: "+972501234567",
  code: "123456",
  updatePhoneNumber: true,
});
```

**Server-side** equivalents are `auth.api.sendPhoneNumberOTP` and `auth.api.verifyPhoneNumber` (same body shape), documented under the plugin's API-method blocks.[^docs-page]

**What actually happens under the hood** (read directly from `packages/better-auth/src/plugins/phone-number/routes.ts` on the `main` branch of `better-auth/better-auth`, in the `verifyPhoneNumber` endpoint handler):[^routes-src]

1. The OTP is checked (either via the plugin's built-in store or your custom `verifyOTP` hook, if you supply one — relevant if you delegate verification to Twilio Verify instead of Better Auth's own OTP storage).
2. If `ctx.body.updatePhoneNumber` is true:
   - `getSessionFromCtx(ctx)` pulls the caller's **existing** session from the request — the same session-resolution helper used everywhere else in Better Auth core, not something phone-specific. If there's no session, it throws `UNAUTHORIZED` / `USER_NOT_FOUND`.
   - It checks no other user already owns that phone number (`PHONE_NUMBER_EXIST` error if so) — i.e., you can't steal a number that's verified on a different account.
   - It calls `ctx.context.internalAdapter.updateUser(session.user.id, { phoneNumber, phoneNumberVerified: true })` — a direct field update on the currently-signed-in user's row.
   - It fires your `callbackOnVerification` hook (if configured) and returns `{ status: true, token: session.session.token, user }` — **the same session token**, not a new one.

Because step 2 keys off `session.user.id` from the caller's existing cookie/session — the exact session your OAuth sign-in already created — this works identically no matter whether that session came from Google, Facebook, or LinkedIn OAuth. There's nothing phone-specific gating who's allowed to call it; any authenticated session qualifies.

**Confirmed by a maintainer, not just inferred from source:** on GitHub issue #7694 (a user hitting `USER_NOT_FOUND` while trying `updatePhoneNumber` against a user that didn't exist yet), Better Auth maintainer `bytaesu` clarified on 2026-01-30: *"`updatePhoneNumber` option is used for already authenticated users"* and noted they'd updated the docs accordingly.[^issue-7694] This is the exact "add phone as a credential on top of an existing authenticated session" scenario ITA-17 asks about.

**Test coverage confirming the flow** (`packages/better-auth/src/plugins/phone-number/phone-number.test.ts`, `main` branch):[^test-src]
- `"should update phone number"` — sends OTP, verifies with `updatePhoneNumber: true` against an already-established session, asserts `getSession()` afterward reflects the new `phoneNumber`/`phoneNumberVerified`.
- `"fires when verifying a new phone number on an authenticated session"` (inside a `describe` block explicitly annotated `@see https://github.com/better-auth/better-auth/issues/4839`) — same flow, asserting the `callbackOnVerification` hook fires with the updated user.

### Gotchas found in the source and issue tracker

1. **No fresh `Set-Cookie` is issued on `updatePhoneNumber`.** The verify handler for this branch returns the token in the JSON body but does not call `setSessionCookie(ctx, ...)` the way the normal sign-up/sign-in phone flow does a few lines later in the same file.[^routes-src] The session itself stays valid (same token), but a client holding cached session/user data (e.g. React state from `useSession()`) will show a stale `phoneNumber` until you explicitly re-fetch (`authClient.getSession()`) after the verify call succeeds — the plugin's own docs example does exactly this (`client.getSession({ fetchOptions: { headers } })` after `verify`) in its test.[^test-src] This was reported as GitHub issue #1697 ("Updating phone number doesn't return new session cookie in verify response"), filed against v1.2.3; it was closed by the stale-bot after no follow-up, not by a code fix — so treat "re-fetch the session client-side after a successful `updatePhoneNumber` verify" as a required step in your onboarding UI, not an edge case.[^issue-1697]
2. **`callbackOnVerification` silently didn't fire on the `updatePhoneNumber` path in versions before the fix landed.** Filed as issue #4839 (reported against v1.3.9): the plugin's early-return in the `updatePhoneNumber` branch bypassed the callback entirely. Fixed by commit `d053a458` ("fix(phone-number): call callbackOnVerification when updatePhoneNumber is enabled (#4894)"), merged 2026-04-22, well before the current stable release line (`v1.6.23`).[^issue-4839][^commit-fix] If you pin an older Better Auth version, verify your `callbackOnVerification` hook actually fires on this path before relying on it (e.g. to sync `phoneVerified` into your own Convex schema).
3. **`updateUser` cannot be used to set a non-null phone number directly** — the plugin installs a `before` hook on `/update-user` that throws `PHONE_NUMBER_CANNOT_BE_UPDATED` for any non-null `phoneNumber` change, specifically to force all phone changes through the OTP-gated `verify` endpoint (this is enforced in `index.ts`'s `hooks.before` array and stated explicitly in the docs: *"non-null phone number updates through updateUser remain blocked"*).[^routes-src][^docs-update] Setting `phoneNumber: null` via `updateUser` **is** allowed, and atomically resets `phoneNumberVerified` to `false` via a `databaseHooks.user.update.before` hook — this is the documented path for a user releasing/changing their number.
4. **Version requirement:** nothing about `updatePhoneNumber` itself is gated behind a specific version beyond the callback fix above — the flag and the core update-on-session behavior are present as far back as the code history examined (issue #7694 reporter was on `1.4.18` and it worked once they added the flag correctly) and remain in the current stable `v1.6.23` and `main`.[^releases] For safety, target **Better Auth ≥ 1.4.9** anyway — see the Convex-specific gotcha below.

## No workaround needed (question 3)

Since question 1 resolves to "supported," there's no need for a custom Convex-mutation-based bypass of the phone plugin's own verification flow. The recommended V0 implementation is to use the plugin's `updatePhoneNumber` flow as designed, with your own Twilio client wired into `sendOTP`/`verifyOTP` (already the plan per `docs/research/auth-provider-comparison.md`'s BYO-Twilio finding), and let Better Auth own the `phoneNumber`/`phoneNumberVerified` columns on the `user` row. The only custom code needed is:
- Re-fetching the session/user client-side after a successful `updatePhoneNumber` verify (gotcha 1 above).
- Reading `user.phoneNumberVerified` (synced into Convex by `@convex-dev/better-auth`) as the gate for "Verified" tier before allowing listing/message actions — same pattern already sketched in `auth-provider-comparison.md`'s integration section.

If a future Better Auth version regresses this behavior, the fallback described in that prior doc's Caveats section — a custom Convex mutation flipping a `phoneVerified` field after your own Twilio Verify check, bypassing the plugin's verify endpoint entirely — remains a viable escape hatch, but nothing found in this research indicates it's currently necessary.

## Convex + TanStack Start compatibility notes (question 4)

- **Convex adapter had a real bug that broke phone OTP verification specifically**, unrelated to the linking question but directly relevant to shipping this on Convex: `get-convex/better-auth` issue #216 documents that the Convex database adapter's `parseWhere()` only converted JS `Date` objects to timestamps, not the ISO date **strings** Better Auth actually passes for `verification` record queries — the resulting `NaN` comparison caused `deleteMany` to wipe out *all* verification records, so OTP verification failed after the first incorrect attempt (any attempt, not just wrong ones, since the whole table got deleted).[^issue-216] The issue reporter confirmed this is **fixed upstream as of `better-auth@1.4.9`** paired with **`@convex-dev/better-auth@0.10.9`**; the fix relies on Better Auth 1.4.8+'s `customTransformInput` correctly round-tripping ISO strings through `transformWhereClause`. **Pin both packages at or above these versions** before building the phone-verification flow on Convex — this is a concrete, version-specific blocker, not a style nit.
- **No TanStack-Start-specific interaction with the phone plugin was found** in Better Auth's issue tracker, docs, or the `get-convex/better-auth` repo. The one known TanStack Start + Better Auth + Convex rough edge on record is the general SSR-auth-check-reruns-on-navigation issue already cited in `auth-provider-comparison.md` (`better-auth/better-auth#7230`), which is about the SSR session-check pattern in general, not phone linking specifically — nothing additional to add here.
- **Session mechanics are core, not plugin-specific**, confirmed against Better Auth's own schema documentation: `session` rows key only on `userId`; `account` rows (which hold `providerId`, i.e. which OAuth provider or credential type was used) are a separate table the session never references.[^schema] This is *why* the OAuth-session-plus-phone-plugin combination works without special-casing — it's a direct consequence of how Better Auth's core schema is shaped, not an accident of the phone plugin's implementation.

## Sources consulted

- Docs: https://www.better-auth.com/docs/plugins/phone-number (specifically the "Update Phone Number" section) — mirrored in the GitHub source at `docs/content/docs/plugins/phone-number.mdx` on `better-auth/better-auth`, `main` branch, fetched directly for exact wording.[^docs-page][^docs-update]
- Docs: https://www.better-auth.com/docs/concepts/database — session/account/user schema shape.[^schema]
- Source: `packages/better-auth/src/plugins/phone-number/routes.ts` and `index.ts`, `better-auth/better-auth`, `main` branch (fetched 2026-07-20).[^routes-src]
- Tests: `packages/better-auth/src/plugins/phone-number/phone-number.test.ts`, same repo/branch.[^test-src]
- GitHub issues: better-auth/better-auth #7694 (maintainer confirmation of intended use), #1697 (stale-session-cookie gotcha, closed unresolved), #4839 (callback-not-firing bug, fixed).[^issue-7694][^issue-1697][^issue-4839]
- GitHub commit: `d053a458` fixing #4839.[^commit-fix]
- GitHub releases: `better-auth/better-auth` release list, confirming current stable is `v1.6.23`.[^releases]
- GitHub issue: `get-convex/better-auth` #216 (Convex adapter OTP-verification bug and its fix version).[^issue-216]

## Citations

[^docs-page]: https://www.better-auth.com/docs/plugins/phone-number
[^docs-update]: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/phone-number.mdx (see "### Update Phone Number" section, lines ~183–202 at time of research)
[^schema]: https://www.better-auth.com/docs/concepts/database
[^routes-src]: https://github.com/better-auth/better-auth/blob/main/packages/better-auth/src/plugins/phone-number/routes.ts ; https://github.com/better-auth/better-auth/blob/main/packages/better-auth/src/plugins/phone-number/index.ts
[^test-src]: https://github.com/better-auth/better-auth/blob/main/packages/better-auth/src/plugins/phone-number/phone-number.test.ts
[^issue-7694]: https://github.com/better-auth/better-auth/issues/7694
[^issue-1697]: https://github.com/better-auth/better-auth/issues/1697
[^issue-4839]: https://github.com/better-auth/better-auth/issues/4839
[^commit-fix]: https://github.com/better-auth/better-auth/commit/d053a458 ("fix(phone-number): call callbackOnVerification when updatePhoneNumber is enabled (#4894)")
[^releases]: https://github.com/better-auth/better-auth/releases (latest non-prerelease tag at research time: `v1.6.23`)
[^issue-216]: https://github.com/get-convex/better-auth/issues/216

## Caveats — verify before committing

- This research reflects the `main` branch of `better-auth/better-auth` as fetched on 2026-07-20, plus the current stable release (`v1.6.23`) and `@convex-dev/better-auth` as referenced in issue #216. Re-check `main` vs. whatever version you actually pin before implementation — Better Auth ships frequently (five `v1.7.0` pre-releases were already tagged at research time).
- The stale-session-cookie behavior (gotcha 1) was verified by reading the *current* `main`-branch source, not just the old issue — as of this research, the `updatePhoneNumber` branch in `routes.ts` still does not call `setSessionCookie`, so treat the "re-fetch session client-side" step as still required, not historical.
- No end-to-end test against a real `@convex-dev/better-auth` + TanStack Start app was run as part of this research — the Convex-adapter bug (#216) and its fix were confirmed by reading the issue thread, not by reproducing it. Prototype the actual `sendOtp` → `verify({ updatePhoneNumber: true })` flow against your Convex dev deployment early, per the original caveat in `auth-provider-comparison.md`, since this document confirms the flow is *supported*, not that it's bug-free in every adapter/version combination.
