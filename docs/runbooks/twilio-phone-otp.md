# Twilio setup for phone verification

Everything that has to be done **in the Twilio console**, by hand, before
`/phone-number/send-otp` can text anybody. The code that consumes it is
`packages/backend/convex/lib/twilio.ts`; this is the half no repository can
hold.

Do it once per Convex deployment — dev and prod get **separate Verify
services**, so a test run cannot spend production's quota or show up in its
logs.

## What you are creating

A **Verify service**: Twilio's own OTP product, which generates the code, sends
it, and checks it. We deliberately do not send the SMS ourselves. Reaching an
Israeli handset otherwise means either an alphanumeric Sender ID (which Israel
requires be pre-registered) or an international long code (which Israeli
carriers filter); Verify carries Twilio's registered senders per country, so
there is no number to buy and no sender to register. The reasoning in full is
at the top of `lib/twilio.ts`.

Three values come out of this, and they are the three the deployment needs:

| Value | Looks like | Where it comes from |
| --- | --- | --- |
| `TWILIO_ACCOUNT_SID` | `AC` + 32 hex | Step 1 |
| `TWILIO_AUTH_TOKEN` | 32 hex | Step 1 |
| `TWILIO_VERIFY_SERVICE_SID` | `VA` + 32 hex | Step 2 |

---

## 1. Account SID and Auth Token

1. Sign in at <https://console.twilio.com> (or create an account at
   <https://www.twilio.com/try-twilio>).
2. The console home page has an **Account Info** panel. Copy the **Account
   SID** and the **Auth Token** (click to reveal).

**Upgrade off the trial before you rely on this.** A trial account will only
send to numbers you have added as *Verified Caller IDs*, and it prefixes every
message with "Sent from your Twilio trial account". Both are fine while you are
testing against your own phone and fatal the moment a real visitor tries.

## 2. Create the Verify service

1. Console → **Explore Products** → **Verify** → **Services** (direct:
   <https://console.twilio.com/us1/develop/verify/services>).
2. **Create new**.
3. **Friendly name: `electo-couch`.** This is not cosmetic — it is dropped into
   the message body, which by default reads *"Your electo-couch verification
   code is: 123456."* Max 30 characters. A wrong or missing name here is how an
   OTP arrives looking like a scam.
4. Create it, then copy the **Service SID** (`VA…`) from the service's page.

## 3. Service settings

On the service you just made:

- **SMS** enabled. Nothing else needs to be — the app only ever asks for `sms`.
- **Code length: 6.** The verify sheet's field is `maxLength={6}` and the copy
  says "six-digit code"; change one and you change all three.
- **Fraud Guard** on (the default). It is Twilio's own block on OTP pumping —
  the attack where somebody drains an account by requesting thousands of codes
  to premium-rate numbers. Leave it alone.
- Code expiry defaults to **10 minutes** and does not need changing. The verify
  sheet's "send another code" is what a visitor does when it lapses.

## 4. Geo permissions — the step that is easy to miss

Console → **Verify** → **Settings** → **Geo permissions**.

Verify keeps its **own** geographic permissions, separate from the Messaging
ones. A country that is switched off here fails at send time, and the
deployment sees an ordinary Twilio refusal with no hint that a checkbox is the
cause.

1. Enable **Israel** for SMS.
2. Enable every country your guests will be arriving from. They are voters
   flying home, so a large share of them will verify a foreign SIM — the UK,
   the US, Germany, France and Canada are the obvious ones, and enabling more
   costs nothing until somebody uses one.

**Israel does not mean every `+972` number.** Twilio moved `+97256` and
`+97259` — Jawwal and Ooredoo — under **Palestine** rather than Israel, so a
visitor on either prefix needs Palestine enabled too, and will otherwise be
refused while every other Israeli number works. Decide that deliberately rather
than discovering it from a support message.

## 5. Hand the three values to Convex

They are Convex **deployment secrets**, never repo files and never Worker vars
(spec §7):

```bash
bunx convex env set TWILIO_ACCOUNT_SID         AC…
bunx convex env set TWILIO_AUTH_TOKEN          …
bunx convex env set TWILIO_VERIFY_SERVICE_SID  VA…
```

Add `--prod` for the production deployment, with **that** deployment's own
Verify service SID.

Nothing warns you if you skip one. The first attempt to verify a phone throws
naming the variable that is missing (`lib/env.ts`), which shows up in the sheet
as "We couldn't send that code" and in the Convex logs as the real sentence.

## 6. Prove it end to end

The one acceptance criterion no test covers, because it needs a real phone and
a real Twilio account:

1. `bun run dev`, sign in with a social account, get through consent to Browse.
2. Press **Post an offer or a request**. The phone sheet should appear —
   **only** now, never at sign-in.
3. Enter your own mobile, in any format. Confirm the SMS arrives and names
   `electo-couch`.
4. Enter the code. The sheet closes and the "Before you post or send a message"
   panel on Browse disappears, without a reload — that panel vanishing is the
   session re-fetch working, and it is the part most likely to be wrong.
5. Check Convex: the Better Auth `user` row now carries `phoneNumber` and
   `phoneNumberVerified: true`.
6. Deliberately mistype a code and confirm the message says the code did not
   match, rather than something generic.

Twilio's own record of all of this is Console → **Verify** → **Logs**, which is
where to look when a code does not arrive. Our logs will not tell you: phone
numbers are kept out of them on purpose (spec §11).

## Cost

Verify bills per *verification started* plus the SMS itself — order of
$0.05 + $0.01–0.09 to Israel at the time of writing. A few thousand visitors is
tens of dollars, which is inside the spec §13 envelope. Check
<https://www.twilio.com/en-us/verify/pricing> for the current numbers.

## If the auth token leaks

Rotate it in the console (Account → API keys & tokens → Auth tokens: create a
secondary, promote it, delete the old one) and run the `bunx convex env set`
for `TWILIO_AUTH_TOKEN` in the same minute. Verification is down in between,
which for this app means nobody can post or message — browsing is untouched.
