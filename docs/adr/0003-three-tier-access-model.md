# Three-tier access: browse needs sign-in, participation needs phone verification

Access to the app has three tiers: **Anonymous** sees only a public landing page; **Authenticated** (social-logged-in, not yet phone-verified) can browse the full directory but not act; **Verified** (phone-verified) can create Postings and send Messages.

**Why gate browse behind sign-in:** primarily **host privacy** — real people's photos, bios, and neighborhoods should not be publicly crawlable or indexable. Requiring social login also raises the sybil floor, since creating many genuine Facebook/Google/LinkedIn accounts is costly. The public landing page is kept anonymous as the growth/conversion surface — it exposes the concept, not any user data.

**Why gate participation behind phone verification, not browse:** phone verification (Twilio OTP) is the hard sybil-resistance layer, so it guards the actions that create trust load — posting and messaging — while looking stays low-friction.

**Explicit non-goal:** the sign-in wall is **not** a DDoS defense. Volumetric attacks hit the edge before any auth check; that threat is handled by Cloudflare (WAF, rate-limiting, bot management) in front of the Workers-hosted app, not by the login gate.
