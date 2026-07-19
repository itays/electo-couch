---
title: "Hosting: Cloudflare vs Fly.io for TanStack Start SSR, and Convex Scaling for Election Week"
date: 2026-07-18
status: research
---

# Hosting: Cloudflare vs Fly.io for TanStack Start SSR, and Convex Scaling for Election Week

**Date:** 2026-07-18

## Executive summary

For electo-couch's TanStack Start SSR frontend, Cloudflare Workers has first-party, actively-maintained deployment support from TanStack itself (an official "Current Partner" since Sep 2025, with a dedicated Vite plugin and a mirrored guide on Cloudflare's own docs site), edge points of presence in Tel Aviv and 57 European cities, and a genuinely usable free tier. Fly.io has no framework-level TanStack Start integration (it's reached only via the generic Node.js/Docker path), no region physically in the Middle East (nearest is Frankfurt/Amsterdam/Paris), and — critically — no free tier for new accounts as of this research (removed for new orgs in Oct 2024; only legacy pre-Oct-2024 orgs keep a small free allowance). For the Convex side, Convex is confirmed fully managed/serverless with automatic provisioning and scaling; the Free/Starter tier's 1M function-calls/month and 1,000-concurrent-session caps are almost certainly too small for an election-day spike, so **Professional ($25/developer/month, 25M calls included, 10,000 concurrent sessions)** is the tier to budget for, with an eye on Business if concurrent sessions or write-contention on shared documents becomes a bottleneck.

**Gist:** Deploy the TanStack Start SSR app on Cloudflare Workers (first-party framework support, Tel Aviv/European edge presence, real free tier) and budget for Convex Professional to safely clear the Oct 27 2026 election-day traffic spike.

---

## Part A — Hosting: Cloudflare vs Fly.io for TanStack Start SSR

### 1. TanStack Start SSR support & deployment DX

TanStack Start's official hosting docs list three **Official Hosting Partners**: Cloudflare, Netlify, and Railway [1]. Cloudflare Workers deployment is first-party and uses `@cloudflare/vite-plugin` plus `@tanstack/react-start/plugin/vite`, with a `wrangler.jsonc` config requiring the `nodejs_compat` compatibility flag and `"main": "@tanstack/react-start/server-entry"` [1][2]. TanStack's own partner page (partnership window "Sep 2025 – Present") states: *"Cloudflare also documents deploying TanStack Start apps on Workers"* and *"Cloudflare is a current TanStack partner, and we think they are a strong option for teams building in this part of the stack"* [3]. Cloudflare mirrors this with its own dedicated framework guide, `developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/`, which documents full SSR/streaming support and a `npm create cloudflare@latest -- --framework=tanstack-start` one-command scaffold [2].

**Fly.io is not mentioned anywhere in TanStack Start's official hosting docs** [1]. The generic path to Fly.io is via TanStack's Node.js/Nitro deployment target — running `node .output/server/index.mjs` from a Nitro build — which Fly.io can then run inside a standard Dockerfile/Node app, using Fly's own generic (framework-agnostic) deploy flow [1][4]. This is a supported-in-principle, unofficial-in-practice path: no TanStack partner page, no Fly-specific adapter, and no Cloudflare-style joint documentation exists for it.

TanStack Start's underlying Nitro/Vite-Environments integration is flagged by TanStack itself as still evolving: *"The `nitro/vite` plugin natively integrates with Vite Environments API as the underlying build tool for TanStack Start. It is still under active development and receives regular updates"* [1] — a caveat that applies to both deployment paths equally, not specifically to either platform.

### 2. Cold-start / latency for Israel + Europe users

Cloudflare's network map (its own primary marketing/infra page) states the network spans **"337 cities · 8 regions"** globally, with Europe described as **"57 cities"** spanning *"from Reykjavík to Istanbul"*, and explicitly lists **Tel Aviv, IL** under its Middle East locations [5]. Cloudflare's Workers docs state Workers run on *"a growing global network of thousands of machines distributed across hundreds of locations"* [6]. (Note: the oft-cited "95% of internet users within 50ms" figure appeared in secondary sources during this research and could not be traced to a live Cloudflare-owned page in this session — treat it as unverified, see Caveats.)

Fly.io's regions doc lists 18 regions total, with no region in Israel or elsewhere in the Middle East; the nearest options are **fra (Frankfurt, Germany), ams (Amsterdam, Netherlands), and cdg (Paris, France)** [7]. Running the app in `fra` would mean every SSR request and Convex round-trip from an Israel-based user crosses ~3,000km to Central Europe and back, whereas Cloudflare can execute the Worker in-region in Tel Aviv itself. This is an architectural inference from the region lists, not a benchmarked latency number from either vendor — no official Fly.io or Cloudflare page in this research published an Israel-specific latency figure (see Caveats).

### 3. Free/cheap-tier fit

**Cloudflare Workers**, per its own pricing docs [8]:
- **Free plan:** 100,000 requests/day, 10 ms of CPU time per invocation, no charge.
- **Workers Standard (paid):** $5/month minimum, includes 10 million requests/month and 30 million CPU-milliseconds/month; overage is $0.30/additional million requests and $0.02/additional million CPU-ms. Max CPU time per invocation is 5 minutes (default cap 30 seconds), 15 minutes for cron/queue-triggered invocations [8].
- Subrequest limits: 50 per invocation on Free, up to 10,000 (configurable to 10M) on Paid [9].

The free tier's 10ms CPU-per-invocation cap is a real constraint for SSR (real-world Worker CPU usage for SSR/auth-heavy paths commonly runs 10–20ms per secondary-source benchmarking, though this specific number is from a non-primary source and not verified against Cloudflare's own docs — see Caveats); in practice this app should plan to be on the $5/month Standard plan from day one, which comfortably covers low/moderate traffic and has generous headroom (10M requests/30M CPU-ms) for a one-week election spike before overage charges (which remain cheap: $0.30/million requests) kick in.

**Fly.io**, per its own pricing docs [10]: *"Plans get complicated, so we just charge based on usage."* There is **no free tier for new organizations** — new signups get a time/usage-limited free trial only (2 VM-hours or 7 days). Legacy organizations that were on the deprecated Hobby/Launch/Scale plans before Oct 7, 2024 keep a small free allowance (up to 3 shared-cpu-1x 256MB VMs, 3GB volume storage, and regional egress allowances), but a brand-new electo-couch project would not qualify [10]. Pay-as-you-go pricing: shared-cpu-1x/256MB ≈ $0.0028/hour (~$2/month) per always-on machine in Amsterdam pricing, egress $0.02/GB in North America/Europe, dedicated IPv4 $2/month, volumes $0.15/GB/month [10]. A minimal always-on Fly deployment (one small VM + IP) lands around $5–10/month baseline — comparable to Cloudflare's paid floor, but without any genuine free tier to run on during early, low-traffic development.

### 4. Deploying out of a Turborepo monorepo

**Cloudflare** has official, documented monorepo support on both surfaces:
- *Workers CI/CD*: official guidance says to *"Set the root directory for each Worker to specify the location of its `wrangler.jsonc`"*, and gives a literal Turborepo example: *"configure a different deploy command for each Worker, for example, `turbo deploy -F product-service`"*; builds trigger per-Worker based on watch paths [11].
- *Pages*: official docs state *"you can utilize tools like npm, pnpm, and Yarn workspaces. You can also use more powerful tools such as Turborepo, NX, or Lerna,"* and that a project's root directory/build command are independently configurable per Pages project, gated on Build System V2+ [12].

**Fly.io**'s official monorepo doc (`fly.io/docs/launch/monorepo/`) takes a generic, framework-agnostic approach: it does **not mention Turborepo or pnpm workspaces at all**. It instead documents path-based flags — `fly deploy ./path/to/app`, `--config ./path/to/fly.toml`, `--dockerfile ./path/to/Dockerfile` — with the caveat that config/Dockerfile paths become relative to the specified working directory once one is passed [13]. Community forum threads (not cited as authoritative, just noted) report friction with pnpm-workspace `node_modules` bloat inside Docker build contexts, reinforcing that this is a DIY Dockerfile exercise rather than a documented first-party pattern.

**Verdict on this axis:** Cloudflare's monorepo guidance is explicitly Turborepo/pnpm-aware and product-documented; Fly.io's is a generic Docker-context mechanism with no monorepo-tool awareness in the official docs.

### 5. Env/secret handling for Convex + auth keys

**Cloudflare Workers**: Secrets and environment variables are both delivered to the Worker via the `env` parameter at runtime — the docs are explicit that *"Secrets are environment variables. The difference is secret values are not visible within Wrangler or Cloudflare dashboard after you define them"* [14][15]. Secrets are set via `wrangler secret put <KEY>` (optionally `--env` for per-environment values), or `.dev.vars`/`.env` files for local dev [15]. Cloudflare's own guidance is unambiguous that plaintext vars and secrets are **runtime-only, not build-time**: *"Do not use plaintext environment variables to store sensitive information. Use secrets or Secrets Store bindings instead"* [14]. For electo-couch this means a Convex deployment URL (non-sensitive, can be a plain var) and any auth provider keys (sensitive, should be `wrangler secret put`) are both injected at Worker runtime, not baked into the SSR build artifact — good for rotating a Convex URL or auth key without a rebuild.

**Fly.io**: `fly secrets set KEY=VALUE` sets encrypted secrets that become environment variables on every Machine belonging to the app at runtime, with a `--stage` option to defer rollout to newly-started Machines rather than immediately restarting running ones [16]. Functionally equivalent to Cloudflare's secrets model — runtime env-var injection, encrypted at rest, CLI-managed.

Both platforms handle this adequately and neither is a differentiator; Cloudflare's dashboard + Wrangler dual path and Fly's `flyctl`-only path are both fine for a small team.

### Recommendation: **Cloudflare Workers**

Rationale, tied directly to this app's shape:

- **Official framework support wins.** TanStack Start treats Cloudflare as a first-party, actively co-documented partner; Fly.io requires falling back to the generic Node/Nitro/Docker path with no framework-specific guidance from either TanStack or Fly. For a green-field app with no existing deployment scaffolding, starting on the officially-supported path reduces integration risk.
- **Geography matches the user base.** Cloudflare has an edge location in Tel Aviv itself plus 57 European cities; Fly.io's nearest region to Israel is Frankfurt/Amsterdam/Paris — meaningfully further from the primary user base for a nationally-focused Israeli civic app.
- **Free tier exists and is real.** Cloudflare's Free plan (100K req/day) is enough to build and soft-launch on before flipping to the $5/month Standard plan ahead of election week. Fly.io has no comparable free tier for a new project as of this research (Oct 2024 policy change), so cost starts from day one.
- **Election-week spike economics favor Workers' request-based pricing.** Cloudflare's Standard plan already includes 10M requests/30M CPU-ms per month for $5, with cheap linear overage ($0.30/M requests) — well suited to a load profile that's low most of the year and spikes hard for one week. Fly.io's always-on VM billing (even at ~$2–5/month per small machine) means either paying for idle capacity year-round or manually scaling machines up before Oct 27 and back down after — an operational step Cloudflare's request-based model avoids entirely.
- **Monorepo support is explicitly documented for Turborepo** on Cloudflare (Workers CI/CD and Pages both), versus Fly's framework-agnostic Docker-path approach.

The one place Fly.io could arguably be preferable — long-lived stateful connections or a need for a persistent Node process — is not this app's shape: SSR read-heavy pages plus Convex-hosted realtime subscriptions mean the "backend" statefulness already lives in Convex, not in the web tier. That removes Fly's main structural advantage.

---

## Part B — Convex scaling/limits/pricing sanity check

### 1. Fully managed / serverless, no autoscaling knobs

Convex's own docs describe automatic provisioning explicitly: the Understanding/Overview page states *"The Convex database is automatically provisioned when you create your project. There is no connection setup or cluster management"* [17]. Convex's product marketing page reinforces this for the query/compute side: *"Automatic caching & scaling so going viral never takes you down"* [18]. Deployments are assigned a **deployment class** (S16, S256, D1024, D2048 — "S" = serverless, "D" = dedicated) that determines concurrency ceilings; Free, Starter, and Professional plans are locked to a single deployment class each, while Business and Enterprise customers can choose per-deployment [19][20]. There is no documented mechanism on any tier for a developer to provision instances, configure replica counts, or set autoscaling thresholds — scaling within a deployment class's concurrency ceiling is automatic and unconfigurable; moving to a higher ceiling is a plan/deployment-class change, not an infra operation. **Caveat:** no single Convex doc page uses the exact phrase "no autoscaling knobs" — this conclusion is synthesized from the provisioning-language + deployment-class-per-plan structure across [17], [19], and [20], not a verbatim quote.

### 2. Plan-based limits by tier

From Convex's pricing page (`convex.dev/pricing`) and technical limits page (`docs.convex.dev/production/state/limits`) [19][20]:

| | Free | Starter | Professional | Business / Enterprise |
|---|---|---|---|---|
| Base price | $0/month | $0/month, pay-as-you-go | $25/developer/month | $2,500/month minimum |
| Developer seats | 1–6 | 1–6 | 1–20 | 50+ |
| Function calls/month | 1,000,000 total (hard cap) | 1,000,000 included; $2.20/additional 1M | 25,000,000 included; $2/additional 1M | Usage-based, ~$2/1M (serverless) or $0.20/1M (dedicated) |
| Database storage | 0.5 GB total (hard cap) | 0.5 GB included; $0.22/GB/mo additional | 50 GB included; $0.20/GB/mo additional | $0.20/GB/mo (serverless) or $0.45/GB/mo (dedicated) |
| Database bandwidth (I/O) | 1 GB/month total (hard cap) | 1 GB included; $0.22/GB additional | 50 GB included; $0.20/GB additional | $0.20/GB (serverless) or $0.15/GB (dedicated) |
| Concurrent sessions (deployment class) | S16 → 1,000 | S16 → 1,000 | S256 → 10,000 | D1024 → 100,000 / D2048 → 200,000 (choosable) |

Deployment-class concurrent **function execution** ceilings, from the technical limits page [20]:

| Deployment class | Concurrent queries | Concurrent mutations | Concurrent actions/HTTP actions |
|---|---|---|---|
| S16 | 16 | 16 | 64 |
| S256 | 256 | 256 | 512 |
| D1024 | 1024 | 512 | 1024 |
| D2048 | 2048 | 1024 | 2048 |

Other documented technical limits [20]: max document size 1 MiB (≤1024 fields, ≤16 nesting levels); function argument size 16 MiB (5 MiB for Node actions); per-transaction limits of 16 MiB data read, 16 MiB data written, 32,000 documents scanned, 16,000 documents written; query/mutation execution time capped at 1 second of user code; Convex-runtime actions capped at 30 minutes, Node actions at 10 minutes.

**No explicit platform-wide requests-per-second or writes-per-second rate limit is published** on the pricing or limits pages found in this research. The practical throughput ceiling is the deployment class's concurrent-execution table above, combined with per-transaction write caps.

**Free plan behavior on overage** is documented explicitly: *"If you exceed the resource limit for an extended period of time, your deployment may return HTTP errors in response to function calls"* [21] — i.e., Free is a hard cap that can start rejecting traffic, not a soft overage. Starter/Professional/Business/Enterprise instead incur metered overage charges while continuing to serve traffic [19][21].

### 3. Election-week peak: which tier, and what to watch

Given the described load shape — read-heavy listings, realtime subscriptions, and distributed writes from many independent contributors, concentrated in the week around Oct 27 2026 with a peak on election day — the **Free and Starter tiers' S16 deployment class (1,000 concurrent sessions, 16 concurrent queries/mutations) is very likely insufficient** for a plausible election-day audience of a national civic app: 1,000 concurrent realtime-subscribed sessions is a low ceiling for a "big traffic spike," and Free's hard 1,000,000-calls/month cap could plausibly be consumed by a single spiky day of realtime subscription updates (each client reconnect/resubscribe and each reactive query re-run counts as function-call volume) [19][20].

**Recommendation: Convex Professional** ($25/developer/month, S256 deployment class → 10,000 concurrent sessions, 256 concurrent queries/256 concurrent mutations/512 concurrent actions, 25,000,000 function calls included, 50 GB storage/bandwidth included) [19][20]. This gives 10x the concurrency ceiling and 25x the monthly call budget of Free/Starter for a modest fixed cost, with metered overage (not hard rejection) if the team underestimates the spike. If pre-election load testing or observability during the run-up shows the app approaching S256's 10,000-concurrent-session or 256-concurrent-query ceilings — plausible if the app goes viral or is linked from major Israeli news outlets on election day — escalate to **Business** for access to the D1024/D2048 deployment classes (100,000–200,000 concurrent sessions), noting Business carries a **$2,500/month minimum** [19], which should be budgeted as a contingency line rather than the default plan for a free civic app.

**Specific things that need attention, regardless of tier:**

- **Optimistic concurrency control (OCC) on shared/aggregate documents.** Convex's database docs describe serializable isolation via OCC: transactions run lock-free and are validated at commit time; *"if two transactions touched the same record and one already committed, the second one fails and the application retries"* automatically [22]. Convex's own guidance warns this becomes a real bottleneck under contention: *"if a mutation always updates the same document and is called many times per second, many of its executions will conflict with each other"* [22]. This is directly relevant to electo-couch's "distributed writes from many hosts posting data" pattern — if many polling-station observers' submissions all touch one shared counter/aggregate/summary document (e.g., a live national tally document), that single document becomes a serialization bottleneck no matter how high the plan's concurrency ceiling is. The data model should shard per-observer or per-station writes into separate documents and aggregate via a read-time or scheduled-job pattern rather than a single hot document, per Convex's own scaling tutorial guidance to design around, not just provision around, contention [23].
- **Free plan's hard cap behavior.** Unlike paid tiers, Free returns HTTP errors once resource limits are exceeded rather than allowing metered overage [21] — reinforces that Free/Starter must not be the production tier for election week itself, even if used during development.
- **No documented RPS/mutations-per-second ceiling was found** on the primary pricing/limits pages — the practical ceiling is the deployment class's concurrent-execution table, so load-test against those specific numbers (e.g., 256 concurrent mutations on Professional) rather than assuming a generic "requests per second" figure exists to check against.

---

## Caveats

- **Time-sensitive pricing/limits.** All Cloudflare, Fly.io, and Convex numbers above were fetched from live docs on 2026-07-18. All three platforms have changed pricing/free-tier terms multiple times in recent years (Fly.io removed its free tier for new orgs in Oct 2024; Cloudflare and Convex both revise pricing pages periodically) — re-verify against the live pages before finalizing budget, especially if implementation is delayed past a few months from this research date.
- **Cloudflare "95% within 50ms" latency claim** appeared in secondary/aggregator sources during this research but could not be traced to a live Cloudflare-owned page in this session; it is **not** used as a cited fact in this document, only Cloudflare's own city/region counts and the Tel Aviv listing from `cloudflare.com/network/` are treated as verified [5].
- **No benchmarked Israel-to-Frankfurt (or Israel-to-Tel-Aviv-edge) latency figure** was found in official Fly.io or Cloudflare docs. The geography-based reasoning in Part A §2 (Cloudflare has in-country/in-region presence, Fly.io does not) is a structural inference from published region/city lists, not a measured latency comparison — recommend a real round-trip-time test against both platforms during a technical spike before fully committing.
- **The claim about SSR CPU usage "commonly running 10–20ms"** on Cloudflare Workers, cited in Part A §3, came from a non-primary aggregator source encountered during search, not from a Cloudflare-owned page, and is flagged inline as unverified — treat only the plan limits themselves (10ms free-tier CPU cap, 30M CPU-ms/month on Standard) as verified facts.
- **Convex "no autoscaling knobs" conclusion is synthesized**, not a verbatim quote from a single Convex doc page — see Part B §1 for the specific pages it's built from.
- **No explicit Convex requests-per-second or mutations-per-second rate limit** was located on the pricing or limits pages during this research; this document treats deployment-class concurrent-execution ceilings as the practical proxy, per Convex's own limits page, but if Convex publishes a distinct RPS-style rate limit elsewhere (e.g., in dashboard-only documentation not indexed here), it was not found.
- **Fly.io monorepo/Turborepo guidance** is based solely on Fly's official `fly.io/docs/launch/monorepo/` page, which is generic/Docker-based; community forum threads about pnpm-in-Docker friction were noted for context but explicitly not cited as authoritative sources.
- **Assumption:** "election week" is read as roughly the seven days bracketing Oct 27, 2026, with a single-day peak on election day itself, per the task's framing — no independent forecasting of actual expected traffic volume was performed (that would require real usage/audience-size estimates outside the scope of this docs-verification task).

---

## Sources

1. https://tanstack.com/start/latest/docs/framework/react/guide/hosting — TanStack Start official hosting doc: lists Cloudflare/Netlify/Railway as official partners, documents the Cloudflare Vite-plugin path, Node/Nitro generic path, and the "still under active development" caveat on the Nitro/Vite-Environments integration.
2. https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/ — Cloudflare's own TanStack Start framework guide: setup steps, `wrangler.jsonc` config (`nodejs_compat`, `main` entry), SSR/streaming support confirmation.
3. https://tanstack.com/partners/cloudflare — TanStack's Cloudflare partner page: confirms "Current Partner" status (Sep 2025–present) and joint documentation.
4. https://tanstack.com/router/latest/docs/how-to/deploy-to-production — TanStack Router/Start generic production deployment guidance (Nitro/Node path relevant to non-partner hosts like Fly.io).
5. https://www.cloudflare.com/network/ — Cloudflare's network map: "337 cities · 8 regions," 57 European cities, lists Tel Aviv, IL under Middle East locations.
6. https://developers.cloudflare.com/workers/reference/how-workers-works/ — Confirms Workers run on "a growing global network of thousands of machines distributed across hundreds of locations."
7. https://fly.io/docs/reference/regions/ — Fly.io's full region list (18 regions); confirms no Middle East region, nearest to Israel are fra/ams/cdg.
8. https://developers.cloudflare.com/workers/platform/pricing/ — Cloudflare Workers pricing: Free plan (100K req/day, 10ms CPU/invocation), Standard plan ($5/mo min, 10M requests + 30M CPU-ms included, overage rates, max CPU time per invocation).
9. https://developers.cloudflare.com/workers/platform/limits/ — Subrequest limits (50/invocation Free, up to 10,000+ Paid) and simultaneous-connection limits.
10. https://fly.io/docs/about/pricing/ — Fly.io pricing: no free tier for new orgs (legacy-only allowance pre-Oct-2024), shared-cpu-1x pricing, bandwidth/egress rates by region, volume/IP pricing.
11. https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/ — Cloudflare Workers monorepo guidance: per-Worker root directory config, Turborepo deploy-command example (`turbo deploy -F product-service`), per-Worker build triggers.
12. https://developers.cloudflare.com/pages/configuration/monorepos/ — Cloudflare Pages monorepo support: npm/pnpm/Yarn workspaces and Turborepo/NX/Lerna support, Build System V2+ requirement.
13. https://fly.io/docs/launch/monorepo/ — Fly.io's official (generic, non-framework-specific) monorepo deployment guidance via path/config/Dockerfile flags.
14. https://developers.cloudflare.com/workers/configuration/environment-variables/ — Cloudflare env vars vs secrets distinction; runtime-only availability; guidance against plaintext secrets.
15. https://developers.cloudflare.com/workers/configuration/secrets/ — `wrangler secret put`, per-environment secrets, `.dev.vars` for local dev.
16. https://fly.io/docs/flyctl/secrets/ — `fly secrets set`, staged rollout via `--stage`, secrets delivered as runtime env vars to every Machine.
17. https://docs.convex.dev/understanding/ — Convex Overview: "The Convex database is automatically provisioned when you create your project. There is no connection setup or cluster management."
18. https://www.convex.dev/ — Convex homepage: "Automatic caching & scaling so going viral never takes you down."
19. https://www.convex.dev/pricing — Convex pricing table: Free/Starter/Professional/Business/Enterprise base prices, seat counts, function-call/storage/bandwidth inclusions and overage rates, Business $2,500/month minimum.
20. https://docs.convex.dev/production/state/limits — Convex technical limits: deployment classes (S16/S256/D1024/D2048) with concurrent session and concurrent query/mutation/action ceilings; document size, transaction, and execution-time limits.
21. https://www.convex.dev/pricing/faq — Convex pricing FAQ: Free plan hard-cap/HTTP-error behavior on overage vs paid tiers' continued-service-with-metered-charges behavior.
22. https://docs.convex.dev/database/advanced/occ — Convex OCC and Atomicity doc: optimistic concurrency control mechanics, automatic retry on conflict, explicit warning about repeated writes to the same document causing conflicts.
23. https://docs.convex.dev/tutorial/scale — Convex's own scaling tutorial: guidance to design data models (indexed queries, avoiding hot documents, using Components) rather than relying solely on infrastructure scaling.
