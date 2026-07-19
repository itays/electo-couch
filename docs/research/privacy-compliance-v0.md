# Privacy & Data-Protection Compliance Research — electo-couch (V0)

*Research date: 2026-07-18. Scope: Israel's Privacy Protection Law (post Amendment 13), GDPR basics for EU-based users, concrete privacy-policy/consent requirements, retention plan, and Convex technical safeguards.*

## Gist

electo-couch's user database (social-login identity + verified phone + neighborhood-level location) almost certainly falls **below the size/sensitivity thresholds that trigger Israeli database-registration or PPA-notification duties post-Amendment-13**, and OTP texts are exempt from the SMS "spam law," but the app should still run a GDPR-lite consent flow, publish a plain-language privacy notice, delete personal data on a short fixed post-election clock, and use Convex's `internalQuery`/field-stripping patterns to keep phone numbers and other PII out of client-visible responses — with a lawyer/DPO doing the final call on registration duty and the privacy-policy text before launch.

---

## 1. Israel's Privacy Protection Law, 5741-1981 — obligations post Amendment 13

**Primary source used throughout this section:** the Privacy Protection Authority's own official guide to Amendment 13, "מדריך | תיקון מס' 13 לחוק הגנת הפרטיות" (Ministry of Justice / הרשות להגנת הפרטיות, dated May 2025), published at [gov.il](https://www.gov.il/BlobFolder/reports/guide_tikon13_professional/he/tikun%2013%20_170825.pdf). This is the regulator's own guidance document, read in full (26 pages). Corroborating secondary sources (IAPP, law firm summaries) are cited only where they add color the primary source didn't cover, and are flagged as such.

### Timeline
- Amendment 13 (חוק הגנת הפרטיות (תיקון מס' 13), התשפ"ד-2024) was passed by the Knesset on **5 August 2024** and took effect on **14 August 2025** (PPA guide, p.3). It is described by the PPA itself as "the most comprehensive and substantive update to Israeli privacy law since the Privacy Protection Law was enacted in 1981."

### Database registration duty (חובת רישום) — sharply narrowed
Per the PPA guide (p.7, "צמצום חובת רישום מאגרי מידע"): the registration duty that used to apply to almost every database in the economy has been **almost entirely eliminated for private-sector bodies**. Registration remains mandatory only for:
1. **Public-body databases** (גוף ציבורי) — except a database containing only that body's own employees' data.
2. **Databases whose primary purpose is collecting personal information for transfer to others as a business or for consideration** (i.e., data brokers, including direct-mail/direct-marketing services) that hold data on **10,000 people or more**.

A database that is *not* covered by these two categories is simply not required to register — but if it was already registered before Amendment 13, it stays registered unless the controller affirmatively asks the PPA to delete the registration.

Failure to register when required carries an administrative fine of **150,000 NIS (doubled to 300,000 NIS if the database holds data on more than 1 million people)** (PPA guide, p.15).

**Applied to electo-couch:** it is not a public body, and its purpose is matching riders with hosts, not selling/transferring personal data as a business — so the data-broker registration trigger doesn't apply regardless of user count. **Conclusion: registration is very unlikely to be required**, but this is a legal characterization judgment call a lawyer should confirm (see Caveats).

### New notification duty (חובת הודעה לרשות) — replaces registration for some
Also new in Amendment 13 (PPA guide, p.7): databases containing **"information of special sensitivity" (מידע בעל רגישות מיוחדת) on more than 100,000 people**, that are *not* otherwise required to register, must **notify the PPA within 30 days** of the database's existence. The notification must include: controller's contact details, DPO's contact details (if a DPO is legally required), and a copy of the database-definitions document required under the Data Security Regulations, 5777-2017.

Failure to notify carries the same 150,000/300,000 NIS fine tier as failure to register (PPA guide, p.15).

**Applied to electo-couch:** the notification duty is keyed to **both** (a) special-sensitivity data **and** (b) a **100,000-person threshold**. A one-time election-logistics app targeting Israelis flying in to vote is very unlikely to reach 100,000 registered users, and (per the sensitivity analysis below) the specific fields collected likely don't clear the "special sensitivity" bar either. **Conclusion: notification duty is very unlikely to apply at V0 scale.** Re-check if the user base unexpectedly scales past ~100,000.

**Important:** the PPA guide explicitly warns (p.7, bolded in original) that **not being subject to registration/notification does not exempt a database from any other obligation under the Privacy Protection Law and its regulations** — all substantive obligations (security regulations, notice duty, access/rectification rights, lawful-processing rules) apply in full regardless of registration status.

### Is phone number / city+neighborhood / employer "sensitive information"?

Amendment 13 replaced the old term "מידע רגיש" (sensitive information) with a new, more precisely enumerated term **"מידע בעל רגישות מיוחדת"** (information of special sensitivity) (PPA guide, p.5). The exhaustive statutory list is:

| Category (Hebrew) | English | Special-sensitivity? |
|---|---|---|
| צנעת חיי המשפחה, צנעת אישות, נטייה מינית | Family/intimate life, sexual orientation | Yes |
| מצב בריאותי, מידע רפואי | Health / medical info | Yes |
| מידע גנטי | Genetic info | Yes |
| מזהה ביומטרי | Biometric identifier | Yes |
| מוצא | Ethnic origin | Yes |
| עבר פלילי | Criminal record | Yes |
| דעות פוליטיות, אמונות דתיות, השקפת עולם | Political opinions, religious beliefs, worldview | Yes |
| הערכת אישיות מקצועית | Professional personality assessment | Yes |
| נתוני שכר ופעילות פיננסית | Salary data, financial activity | Yes |
| נתוני מיקום ותעבורה **שנוצרו ע"י ספק מורשה** לפי חוק נתוני תקשורת | Location/traffic data **generated by a licensed telecom carrier** under the Communications Data Law | Yes |
| נתוני מיקום המלמדים על קטגוריה רגישה אחרת | Location data that reveals another sensitive category | Yes |
| מידע שחלה עליו חובת סודיות בדין | Info subject to a statutory confidentiality duty | Yes |

**Phone number** — not on this list at all. It is ordinary "personal information" (מידע אישי, the new broad definition covering any data relating to an identified/identifiable person — PPA guide, p.5), not "special sensitivity" information. It still needs to be handled lawfully and securely, just not under the heightened special-sensitivity regime.

**City + neighborhood** — the special-sensitivity "location data" category is specifically defined as data **generated by a licensed telecom carrier** (e.g., cell-tower triangulation under the Communications Data Law), not self-reported "I live in neighborhood X" data typed by a user into a form. Self-reported neighborhood-level location is ordinary personal information, not special-sensitivity data — **unless** it functions to reveal one of the other sensitive categories (e.g., a neighborhood strongly correlated with a specific religious community could arguably reveal religious affiliation in context — a nuance worth a lawyer's sanity check, but not a bright-line trigger).

**Employer (via LinkedIn)** — not on the special-sensitivity list either (it's not "financial activity/salary," just an employer name). Ordinary personal information.

**Practical conclusion:** none of electo-couch's three flagged fields (phone, city+neighborhood, employer) clearly qualifies as "information of special sensitivity" under the post-Amendment-13 definition, which keeps the app out of the 100,000-person notification trigger and out of several DPO-appointment triggers that key off special-sensitivity processing. All fields are still "personal information" and fully subject to the Act's general obligations (lawful processing, notice, security, access rights).

### Other Amendment 13 changes relevant to a V0 app

- **DPO (ממונה על הגנת הפרטיות) mandatory-appointment duty** (PPA guide, pp.8-11): required for public bodies; for controllers whose main business is data-brokering with 10,000+ people; for controllers engaged in **large-scale systematic monitoring** of people's behavior/location (the guide's own examples are cellular companies and search engines); or for controllers whose main business involves **large-scale special-sensitivity data processing**. Banks, insurers, and hospitals are named explicitly. **electo-couch does not obviously fall into any of these buckets** at V0 scale — it is not systematically tracking movement, its core business isn't data brokering, and it doesn't process special-sensitivity data at scale. A lawyer should confirm, since "systematic monitoring... in significant scope" is a judgment call. The PPA gave organizations a grace period on DPO enforcement until **31 October 2025**.
- **Expanded notice duty (חובת היידוע, §11)**: when collecting personal data directly from a person, the collector must now also disclose (PPA guide, p.12): whether providing the data is a legal duty or voluntary, and the consequence of refusal; the purpose of collection; who the data will be shared with and why; the existence of the right to access one's data (§13); and the existence of the right to request correction (§14). This maps directly onto what electo-couch's signup/consent screen must say (see §3 below).
- **Statutory damages without proof of harm**: up to 10,000 NIS per violation for specific failures (e.g., no notice given, no access right honored) (PPA guide, p.13), and the previously-shortened 2-year limitation period for privacy claims was abolished — ordinary 7-year limitation now applies (PPA guide, p.13).
- **Data-security regulations still apply in full regardless of registration status**: the Privacy Protection (Data Security) Regulations, 5777-2017, require (among other things) a database-definitions document, an access-control/authorization procedure, staff training, incident logging, and — critically — a duty to **report serious security incidents (אירוע אבטחה חמור) to the PPA** (Regulation 11(d)(1); administrative fine for failure to report: 80,000 NIS at medium security level / 320,000 NIS at high security level, doubled above 1M data subjects — PPA guide, p.19). This is effectively Israel's data-breach-notification duty and applies to electo-couch's database regardless of its registration status.
- **EEA-transferred-data regulations**: the Privacy Protection Regulations (Provisions Concerning Data Transferred to Israel from the European Economic Area), 5783-2023, impose extra data-quality/retention/notice duties on data originating from the EEA, and — as of **1 January 2025** — these rules also cover Israeli data commingled in the same database as EEA-origin data (PPA guide, p.21). Relevant if EU-resident users' data ends up in the same Convex tables as Israeli users' data, which it will.
- **Direct-marketing rules** (§§17ד–17ו, referenced PPA guide pp.15-17): govern databases used for direct-mail/marketing services specifically (opt-out rights, sourcing records). Not directly triggered by OTP verification texts (see §3).

**Sourcing note:** all of the above is drawn directly from the PPA's own May-2025 guide — a primary regulatory source, not a law-firm interpretation. Where secondary sources (IAPP, Pearl Cohen, Library of Congress Global Legal Monitor) were used only to corroborate the 14 August 2025 effective date, they aligned with the PPA guide's own stated date. See also: [IAPP: Israel marks a new era in privacy law](https://iapp.org/news/a/israel-marks-a-new-era-in-privacy-law-amendment-13-ushers-in-sweeping-reform), [Library of Congress Global Legal Monitor](https://www.loc.gov/item/global-legal-monitor/2025-11-17/israel-amendment-to-privacy-protection-law-goes-into-effect/).

---

## 2. GDPR basics if EU-based users use the app

### Lawful basis
Article 6(1)(a) GDPR — consent — is the applicable basis, quoting the operative text: *"the data subject has given consent to the processing of his or her personal data for one or more specific purposes"* ([Art. 6 GDPR, official text mirror](https://gdpr-info.eu/art-6-gdpr/)). This fits electo-couch: the app is opt-in and use of the service is not "necessary for the performance of a contract" in the strict Art. 6(1)(b) sense (there's no service the user is contractually owed absent using the platform), so consent is the cleanest basis rather than trying to stretch "contract necessity." Consent under GDPR must be **freely given, specific, informed, and unambiguous** (Art. 4(11) and Art. 7 GDPR; see EDPB Guidelines 05/2020 on consent, [edpb.europa.eu](https://edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-052020-consent-under-regulation-2016679_en) — the full guideline PDF was not machine-readable via fetch, so full detail wasn't independently re-verified beyond the summary metadata on the EDPB page itself; the freely-given/specific/informed/unambiguous test is standard, well-established GDPR doctrine).

### Core data-subject rights to support practically
- **Right of access** (Art. 15): a user must be able to get a copy of their stored data.
- **Right to erasure** (Art. 17) — quoting the ground most relevant here: erasure is required when *"the personal data are no longer necessary in relation to the purposes for which they were collected"* or when *"the data subject withdraws consent... and where there is no other legal ground for the processing"* ([Art. 17 GDPR](https://gdpr-info.eu/art-17-gdpr/)). Controllers must erase "without undue delay."
- **Right to rectification** (Art. 16): users must be able to correct inaccurate profile data (name, phone, neighborhood, etc.).
- These three (access, erasure, rectification) are the practical minimum bar; Art. 21 (object) and Art. 20 (portability) are lower priority for a V0 given the small, short-lived dataset.

### Art. 13 information/notice duties
When collecting data directly from the data subject, Art. 13 requires disclosing (full list, [Art. 13 GDPR](https://gdpr-info.eu/art-13-gdpr/)): controller identity/contact; DPO contact (if any); purposes and legal basis of processing; legitimate interests pursued (n/a here since basis is consent); recipients/categories of recipients; details of any third-country transfer and safeguards; **retention period or the criteria for determining it**; the rights to access/rectify/erase/restrict/object; the right to withdraw consent; the right to lodge a complaint with a supervisory authority; whether data provision is mandatory/voluntary and consequences of refusal. This is essentially the checklist for electo-couch's privacy notice (§3 below) — note the overlap with Israel's own expanded §11 notice duty above.

### Storage limitation principle (also feeds into §4)
Art. 5(1)(e) GDPR: personal data must be *"kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed"* ([Art. 5 GDPR](https://gdpr-info.eu/art-5-gdpr/)).

### Israel's EU adequacy status
Israel has held an EU adequacy decision since **2011** (Commission Decision 2011/61/EU). The European Commission's official adequacy-decisions overview page ([commission.europa.eu](https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en)) still links to that original 2011 decision text on EUR-Lex; the live page fetched did not show a distinct, separately-dated 2024 decision document. However, per the Commission's own **first periodic review of adequacy decisions**, Israel's adequacy status was **reconfirmed on 15 January 2024** alongside ten other adequate jurisdictions — this is independently corroborated by (a) Israel's own PPA, in its official Amendment-13 guide, which states the adequacy status "was recently reaffirmed by the EU in January 2024" (PPA guide, p.3 — a primary Israeli-government source), and (b) multiple law-firm/press write-ups of the Commission's January 2024 report ([Pearl Cohen](https://www.pearlcohen.com/eu-renews-israels-data-protection-adequacy-recognition/), [IAPP](https://iapp.org/news/a/european-commission-upholds-11-adequacy-decisions), [law.co.il](https://www.law.co.il/en/news/2024/01/15/eu-renews-israels-data-protection-adequacy-recognition/)). **Net: adequacy remains in force as of this research date (July 2026)**, meaning EU→Israel personal-data transfers do not require additional safeguards like Standard Contractual Clauses. **Sourcing caveat**: the exact text of the Commission's 2024 review report was not independently fetched and read in full (only summarized via secondary sources plus the PPA's own reference to it) — a lawyer/DPO should pull the actual Commission report before relying on this for a cross-border data-transfer opinion. Note also that civil-society groups (EDRi, Access Now) have publicly challenged the 2024 reconfirmation on rule-of-law/mass-surveillance grounds — this doesn't change the current legal status but is worth knowing as background if the topic becomes politically sensitive for the project.

---

## 3. What the privacy policy + consent flow must concretely cover

Combining the Israeli §11 notice duty (post-Amendment-13) and GDPR Art. 13, the privacy notice/consent screen should disclose, in plain language:

1. **Who is the controller** (the electo-couch operator) and how to contact them regarding privacy.
2. **What data is collected**: name, email, profile photo, possibly employer (from Google/LinkedIn OAuth); verified phone number (via Twilio SMS OTP); city + neighborhood.
3. **Why** each category is collected (matching riders with hosts, verifying identity via phone, showing approximate location for matching — not exact address).
4. **Legal basis**: consent (explicit opt-in), stated plainly.
5. **Who it's shared with**: the matched counterpart (host/rider) sees relevant profile fields; Convex (infrastructure processor); Twilio (SMS processor); Google/LinkedIn (as OAuth identity providers, not recipients of new data from you). No sale or third-party marketing use.
6. **Retention period** (or the criteria — point to §4 below): a stated post-election deletion window.
7. **User rights**: access, correction, deletion — and *how* to exercise them (email/support contact or in-app control), consistent with both Israeli §13/§14 rights and GDPR Art. 15-17.
8. **Whether providing data is mandatory or voluntary**, and the consequence of not providing it (e.g., "without a verified phone number we cannot connect you with a match").
9. **Right to lodge a complaint** with the Israeli PPA (for Israeli users) and, for EU-resident users, their home member state's supervisory authority.
10. **Whether registered with the PPA database registry** — per §1, likely "not required to register," but state plainly rather than staying silent, since silence itself isn't a §11-compliant notice.

### Consent capture mechanics for a social-login + SMS-OTP flow
- **Social login (Google/LinkedIn OAuth)**: OAuth itself doesn't constitute GDPR/Amendment-13 consent to *electo-couch's* processing — it's the user authenticating and authorizing data release from the IdP. electo-couch still needs its **own** explicit, separate consent checkbox/screen (not pre-ticked, not bundled into "sign in") presented before or at account creation, satisfying the "freely given, specific, unambiguous" test. A one-line "by continuing you agree to our Privacy Policy" with a link, shown *before* the OAuth redirect and requiring an affirmative action (not just proceeding), is the minimum credible pattern.
- **Phone verification (Twilio SMS OTP)**: the OTP text itself is a transactional/service message, not something requiring separate marketing-style consent (see below) — but the user must still have consented to *having their phone verified and stored* as part of the general privacy-notice consent above, before the OTP is triggered.
- Keep a **timestamped consent record** (Convex is a database — trivial to add a `consentedAt` field + policy version string on the user document) so you can demonstrate consent was given, per which policy version, and when — useful for both GDPR accountability (Art. 5(2)) and Israeli §11 notice-duty evidence.

### Israeli Communications Law §30A ("spam law" / חוק הספאם) and OTP texts
Section 30A of the Telecommunications Law (Bezeq and Broadcasts) prohibits sending "advertising matter" (דבר פרסומת) via SMS/fax/autodialer/email **without prior express consent**. The statutory definition of "דבר פרסומת" centers on **offers to purchase a product or service, or requests for donations** — i.e., marketing/solicitation content. A transactional OTP verification code is neither an offer to purchase anything nor a donation request; it does not fall within the statutory definition of advertising matter, so it should not require §30A-style separate marketing consent. **Sourcing caveat**: this conclusion is drawn from a secondary source (Hebrew Wikipedia's article on "חוק הספאם," which quotes the operative statutory language directly, plus a general web search) rather than from having independently pulled and read the full primary text of Communications Law §30A on Nevo/gov.il — a lawyer should do a final confirming read of the primary statutory text before relying on this for launch, though the conclusion (transactional/OTP ≠ advertising matter) is consistent with how the exemption is understood across the secondary sources found and is the same logic Israeli courts/regulators apply generally (service/transactional messages are outside the scope of anti-spam consent regimes intended to target unsolicited marketing).

---

## 4. Retention / deletion plan for a one-time event

Grounded in both regimes' minimization principles — Israel's Privacy Protection Law general processing-limited-to-purpose rules plus the Data Security Regulations' "excess information" check duties, and GDPR Art. 5(1)(e) storage limitation (quoted in §2) — the purpose of electo-couch's data (matching riders/hosts around the Oct 27, 2026 election) has a **natural, hard expiry**: once the election has passed and travel/hosting logistics have concluded, there is no ongoing purpose for holding verified phone numbers, neighborhoods, or identity data.

**Proposed concrete window:**

| Data category | Retention trigger | Proposed deletion point |
|---|---|---|
| Account/profile data (name, email, photo, employer) | Election date (Oct 27, 2026) | **Delete or irreversibly anonymize 4–6 weeks post-election** (e.g., by Dec 1, 2026) — leaves a short buffer for post-event disputes/support tickets, then purges |
| Verified phone number | Election date | Same window as above — phone numbers are the most re-identifying and highest-value-to-attacker field; no reason to keep beyond the buffer |
| City + neighborhood location | Election date | Same window |
| Match/booking records (who hosted whom) | Election date | Same window, unless retained in aggregated/anonymized form for post-mortem stats (e.g., "how many matches were made") — strip all personal identifiers before any such retention |
| Consent records / policy-version log | Statute-of-limitations driven, not purpose driven | Retain a minimal non-identifying record of "consent was given, policy vX, timestamp" for longer (e.g., 1-2 years) if needed to defend against a claim, but this can be decoupled from the identifying profile data once the profile itself is deleted |
| Security/audit logs (login events, etc.) | Operational | Follow Convex's own log retention (short by default — see §5); don't independently extend retention of PII-bearing logs beyond what's operationally needed |

**Recommendation**: pick and publish one number (e.g., "we delete your account data 45 days after the election") in the privacy notice itself — this satisfies both Israel's §11 requirement to state retention criteria and GDPR Art. 13(2)(a)'s requirement to state "the period for which the personal data will be stored, or if that is not possible, the criteria used to determine that period." Build the deletion as an actual scheduled Convex job/cron, not a manual process, so it's reliable and auditable.

Also worth an explicit **pre-election opt-in expiry**: if a user creates a profile but the matching event concludes without them using it, don't let stale accounts linger — the same automatic post-election purge handles this without extra logic.

---

## 5. Convex-specific technical safeguards

### Encryption
Per Convex's official security page ([convex.dev/security](https://www.convex.dev/security)): **all customer data (source code, databases, file storage, search indexes) is encrypted at rest using 256-bit AES**; all data in transit (internal and external) is encrypted via TLS/SSH. Convex is hosted on AWS, which itself carries SOC 2 Type II, ISO 9001, GDPR, HIPAA, and FedRAMP certifications (per the same page).

### Compliance posture
- Convex states it is **SOC 2 Type II compliant**, with third-party systems audited at least annually ([convex.dev/security](https://www.convex.dev/security)).
- Convex is **HIPAA-eligible** for covered entities with a signed BAA (not relevant to electo-couch, noted for completeness).
- Convex publishes an official **Data Processing Agreement** at [convex.dev/legal/dpa](https://www.convex.dev/legal/dpa) and a separate "Data Protection Addendum" page at [convex.com/data-protection-addendum](https://www.convex.com/data-protection-addendum) — confirming Convex acts as a GDPR data **processor** on the customer's behalf and offers contractual GDPR-compliance terms. **Sourcing caveat**: the WebFetch tool could only retrieve the DPA page's navigation/header, not the full substantive contract text (return/deletion-on-termination terms, sub-processor list, SCC mechanics for the US-hosted default region) — a founder should open [convex.dev/legal/dpa](https://www.convex.dev/legal/dpa) and [convex.dev/legal/subprocessors](https://www.convex.dev/legal/subprocessors) directly in a browser and read the full text before signing up, rather than relying on this summary.
- Convex's default/base hosting is **US-located**; per Convex's own blog announcement ("Just landed in Europe," [news.convex.dev](https://news.convex.dev/we-finally-got-our-eu-visa/)) and the official [Regions doc](https://docs.convex.dev/production/regions), **Convex now offers an EU West (Ireland, aws-eu-west-1) deployment region**, available on all plans including free, at roughly 30% higher resource-based pricing than US East. This is directly relevant: if EU-resident users' data is a concern, **choosing the EU region at project-creation time keeps that data hosted in the EU** (note: an existing deployment's region cannot be changed after the fact — must be decided up front or migrated via backup/restore).

### Keeping sensitive fields (phone number) out of client-visible queries
Convex's official function-visibility model, per the [Functions docs](https://docs.convex.dev/functions/internal-functions) and [Best Practices guide](https://docs.convex.dev/understanding/best-practices/): functions declared as **`query`/`mutation`/`action`** are public and callable by any client; functions declared as **`internalQuery`/`internalMutation`/`internalAction`** can only be invoked by other server-side Convex functions (never directly by a client), which is the pattern to use for any function that needs to touch raw phone numbers or other sensitive fields.

For data that must be *partially* visible (e.g., a matched user should see the other party's name and city, but never their raw phone number until a match is confirmed, and never their exact address at all), Convex's own best-practices doc explicitly recommends: strip/omit specific fields **inside the public query function itself**, before returning — i.e., write a public query that reads the full document internally but constructs and returns a reduced object (e.g., `{name, city, neighborhood}` without `phone`), rather than ever returning a full raw document to the client. The guide gives the exact scenario: *"one user might be able to see other users' names but not their email"* — same pattern applies to phone number here. Combine this with **argument/return-value validators** ([Validation docs](https://docs.convex.dev/functions/validation)) to enforce the shape of what a query is allowed to return, which the docs flag as a security-relevant control, not just a type-safety one.

**Concrete recommendation for electo-couch**: keep phone number (and any other fields you don't want client-visible pre-match) in the `users` table, but never expose it through a general-purpose public `getUser`/`listUsers` query. Write a narrow public query (e.g., `getMatchContactInfo`) that only reveals the phone number to the two specific parties of a *confirmed* match, and even then only via a query gated by an authorization check on the caller's identity — everything else (browsing/discovery views) should go through queries that return a hand-picked subset of fields.

### Logs / PII-in-logs guidance
Convex's dashboard [Logs docs](https://docs.convex.dev/dashboard/deployments/logs) state that **the dashboard only retains logs for the last 1,000 function executions** by default — a short, rolling window, not indefinite retention. For longer retention (e.g., for debugging), Convex offers **Log Streams** (to Axiom, Datadog, PostHog, or a custom webhook — [Log Streams docs](https://docs.convex.dev/production/integrations/log-streams/)), which is a **Pro-plan** feature and pushes logs to a third-party destination the developer controls. Convex's own docs don't explicitly warn against logging PII, but the practical implication is: (a) avoid `console.log`-ing phone numbers or full user objects inside Convex functions, since anything logged is visible in the dashboard (and to teammates with dashboard access) for as long as it's retained; (b) if a log stream is configured to an external destination, that destination's own data-retention/PII policies become part of electo-couch's compliance surface too — don't stream PII-laden logs to a third party without checking that provider's terms.

---

## Prioritized, actionable compliance checklist for V0

1. **Write and publish a plain-language privacy notice** covering the ten disclosure items in §3 (who/what/why/legal basis/sharing/retention/rights/mandatory-or-not/complaint routes/registration status) — this single artifact satisfies most of Israel's §11 notice duty and GDPR Art. 13 simultaneously.
2. **Build an explicit, un-bundled consent checkbox/screen** before/at account creation (not baked into the OAuth "Sign in with Google" click) — record `consentedAt` + policy version on the user document in Convex.
3. **Implement the post-election auto-deletion job** (Convex cron/scheduled function) that purges or anonymizes phone number, neighborhood, employer, and profile data on a fixed, published date (recommend ~45 days post-election). Publish that exact window in the privacy notice.
4. **Never expose phone number (or other sensitive fields) through general/public Convex queries.** Route any read of phone number through a narrow, authorization-gated query limited to confirmed-match counterparts; use `internalQuery` for anything server-only. Add return-value validators to enforce field shape.
5. **Choose the Convex EU West (Ireland) region at project creation** if EU-resident users are expected in meaningful numbers, to keep their data EU-hosted (region can't be changed after the fact — decide before building).
6. **Build user-facing "view my data / delete my account" self-service** (even a simple support-email flow is acceptable at V0) to practically support GDPR Art. 15/17 and Israeli §13/§14 access/deletion rights.
7. **Avoid logging phone numbers or full user objects** in Convex function logs; if a log stream to a third party (Axiom/Datadog/etc.) is set up, confirm that destination doesn't retain PII longer than electo-couch's own policy.
8. **Get a lawyer to sign off on the "no registration/no notification/no DPO required" conclusion** (§1) before launch — it's a defensible read of the PPA's own guide at expected V0 scale, but it's a legal characterization, not a certainty, and the consequence of getting it wrong (100,000+ NIS fines) is real.
9. Confirm the OTP-messages-are-not-"advertising-matter" conclusion (§3) against the primary text of Communications Law §30A, or against actual Twilio/PPA guidance, before relying on it long-term (low risk, but not independently verified against primary statutory text here).
10. Read the full Convex DPA and Subprocessors list at [convex.dev/legal/dpa](https://www.convex.dev/legal/dpa) / [convex.dev/legal/subprocessors](https://www.convex.dev/legal/subprocessors) directly (this research could only retrieve the DPA page's navigation shell, not the full contract text).

---

## Caveats — where a lawyer/DPO is genuinely needed

- **Final call on Israeli database registration/notification/DPO duty.** This document concludes "very unlikely to apply at V0 scale" based on a full read of the PPA's own official guide, but the guide's thresholds involve judgment calls (e.g., whether neighborhood-level location "reveals" a sensitive category in context, whether matching riders/hosts constitutes "systematic monitoring... in significant scope") that a privacy lawyer should sign off on, especially before any scale-up past 10,000-100,000 users.
- **Cross-border transfer mechanics beyond adequacy.** Israel's EU adequacy status appears to remain in force (reconfirmed Jan 2024), but this was corroborated via secondary sources and the PPA's own guide rather than a full independent read of the European Commission's 2024 review report — a lawyer should confirm before treating EU→Israel transfers as safe-by-default, especially given ongoing civil-society challenges to the decision (noted in §2).
- **Final legal sign-off on the actual privacy-policy text.** This document gives the content checklist (§3); translating that into binding legal language (especially bilingual Hebrew/English, and any Arabic if relevant to the target audience) should get a lawyer's pass before publishing.
- **Communications Law §30A primary-text confirmation.** The OTP-exemption conclusion (§3) rests on a secondary source (Wikipedia's summary, which does quote statutory language) plus general reasoning, not an independently fetched and read primary Nevo/gov.il legislative text — low-risk to leave as-is for V0 but worth a quick lawyer confirmation, especially since Twilio itself operates internationally and its own delivery/compliance terms are a separate contractual layer worth checking.
- **Convex DPA/Subprocessors full text.** Not independently readable via automated fetch in this research pass (only the page shell loaded) — read directly before relying on Convex's processor commitments in a signed agreement or privacy-policy representation.
- **Whether any EU users are "targeted"** in the GDPR Art. 3(2) sense (as opposed to merely using the app) matters for whether GDPR applies extraterritorially at all — if electo-couch is purely Hebrew-language, Israel-focused, and not specifically marketed to EU residents, a lawyer may conclude GDPR's territorial scope doesn't even engage, which would simplify things; this document assumed GDPR applies out of caution per the task brief, but that's a legal question worth resolving explicitly.
