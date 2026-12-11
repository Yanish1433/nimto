# Payments (eSewa and Khalti)

One payment of Rs 1499 sets one wedding's `is_paid`: every premium design and the 10-photo gallery.
Only the wedding's owner can pay.

## Test mode

**Production must never run in test mode.** eSewa's test account is public (below), so a test payment on the live
site would unlock premium for free. The app enforces this: test mode (the default when `ESEWA_MODE` or
`KHALTI_MODE` is unset) works only when

- the app's built-in address (`NEXT_PUBLIC_APP_HOST`) **and** the address being browsed are both `localhost`,
  `127.0.0.1` or `[::1]`, or
- `PAYMENT_ALLOW_TEST=1` is set. This is for a staging copy only. **Never set it in production.**

Anywhere else, a provider in test mode is off: no real button, and no payment is confirmed (eSewa shows the demo
below instead). Each payment also records the mode it was started in (`payments.live`), and one started in test is
never confirmed in live, or the reverse.

## Demo mode (live site)

Where test mode is not allowed and `ESEWA_MODE` is unset or `test`, the premium box shows **Try eSewa (test)**.
This is the default on the live site and needs no setup, secret or migration.

- A wedding's member is sent to eSewa's test page, signed with the public sandbox values (never a live key).
- The way back is `/api/payments/esewa/demo/<subdomain>/done` or `/cancelled`. It only redirects to the editor,
  which says it was a test. Nothing is written to the database, and premium stays locked.
- While the demo shows, no real button does, Khalti's included.

Set `ESEWA_MODE=off` to hide eSewa entirely (no demo, test or live).

## Setup

1. **Database.** Supabase > SQL Editor > run `supabase/migrations/0014_payments.sql`.
   **Run it, and store the hash (step 3), before you give the app the secret (step 4).** The app shows the
   payment buttons as soon as it has the secret; it does not check the database. Without 0014 a payment cannot
   start, and without the hash it cannot be recorded.
2. **Make the confirm secret** (Git Bash, on your machine):
   ```bash
   S=$(openssl rand -base64 32); echo "secret: $S"; printf %s "$S" | openssl dgst -sha256
   ```
3. **Store its hash** (only the hash) in the SQL Editor:
   ```sql
   insert into public.payment_config (id, secret_sha256) values (1, decode('<64 hex characters>', 'hex'))
     on conflict (id) do update set secret_sha256 = excluded.secret_sha256;
   ```
4. **Give the app the secret.**
   - `npm run preview` (local Worker): a line in `.dev.vars`: `PAYMENT_CONFIRM_SECRET=...`
   - `npm run dev`: it does not read `.dev.vars`. Set it in the shell first
     (`PAYMENT_CONFIRM_SECRET='...' npm run dev`). eSewa's redirect needs `NEXT_PUBLIC_APP_HOST` (or
     `NEXT_PUBLIC_ROOT_DOMAIN`) to be the address you are browsing, e.g. `localhost:3000`.
   - Production: `npx wrangler secret put PAYMENT_CONFIRM_SECRET`

   Never put it in an `.env*` file: the build compiles those into the Worker (`npm run deploy` refuses).
5. **Check.** Run `supabase/tests/rls_check.sql`; every row must pass. It does not change your stored hash.

## Settings (server only)

| Name | Default in test mode | Notes |
| --- | --- | --- |
| `PAYMENT_CONFIRM_SECRET` | none | Required. Without it there are no real buttons (the demo needs none). |
| `PAYMENT_ALLOW_TEST` | unset | `1` allows test mode away from localhost. Staging only. |
| `ESEWA_MODE` | `test` | `test`, `live` or `off`. Unset or `test` away from localhost is the demo. |
| `ESEWA_PRODUCT_CODE` | `EPAYTEST` | Required in live |
| `ESEWA_SECRET_KEY` | eSewa's public test key | Required in live; a Worker secret |
| `KHALTI_MODE` | `test` | `test` or `live` |
| `KHALTI_SECRET_KEY` | none | A Worker secret. The Khalti button appears only when it is set. |

## Testing

**eSewa** (from developer.esewa.com.np/pages/Epay):
eSewa ID `9711111111` (or `...2`, `...3`), password `Test@123`, MPIN `1122`, token `123456`.

**Khalti**: sign up at https://test-admin.khalti.com/#/join/merchant (admin OTP `987654`), copy the test secret key
and set it as `KHALTI_SECRET_KEY`. Pay with Khalti ID `9800000000`–`9800000005`, MPIN `1111`, OTP `987654`.

To test on your machine, set `NEXT_PUBLIC_APP_HOST` (or `NEXT_PUBLIC_ROOT_DOMAIN`) to e.g. `localhost:3000` and
browse the app at that address.

## How a payment goes

1. The editor's button calls a Server Action. `start_payment` writes a `pending` row with the price. While a
   pending row under 15 minutes old exists, the editor says a payment is in progress and offers to check it
   instead, so nobody pays twice. A wedding gets at most 10 payment rows in 24 hours.
2. The browser goes to eSewa (a signed form post) or Khalti (the `payment_url` from `initiate`).
3. The way back (`/api/payments/esewa/success`, `/api/payments/khalti/return`, or `/api/payments/check/<ref>`)
   asks eSewa's status API or Khalti's lookup. Only a completed payment of the full amount calls
   `confirm_payment`, which marks the row and the wedding paid. The provider's status API is the only thing that can
   say "paid". A "cancelled" or "failed" answer marks the row `failed`, so they can try again at once.
4. The couple lands back on the editor with "successful", "cancelled", "failed" or "pending, check again".

## If someone paid but is not unlocked

This happens if they closed the tab before coming back. Find the row:

```sql
select ref, provider, status, live, created_at from public.payments
where wedding_id = (select id from public.weddings where subdomain = 'their-subdomain') order by created_at desc;
```

Then open `https://nimto.yanish.com.np/api/payments/check/<ref>`. It asks the provider and unlocks only if the
money really arrived. Try it even if the row says `failed`.

## Limits of this version

- **No background re-check.** A payment is only looked at when someone comes back through one of the addresses
  above.
- **Refunds do not lock a wedding again.** Set `is_paid = false` by hand.
- **A `failed` row can turn `paid`** if the provider later reports it complete. That is on purpose: money that
  arrived must unlock.

## Going live

1. Get a merchant product code and secret key from eSewa, and a live secret key from https://admin.khalti.com.
2. `npx wrangler secret put ESEWA_SECRET_KEY`, `ESEWA_PRODUCT_CODE`, `KHALTI_SECRET_KEY`.
3. Set `ESEWA_MODE=live` and `KHALTI_MODE=live` the same way. If Khalti goes live before eSewa, set
   `ESEWA_MODE=off`, or the eSewa demo hides the Khalti button.
4. Remove test rows if you like (`delete from public.payments where not live;`), and set `is_paid = false` on weddings that were
   unlocked with test money.
5. Make one small real payment end to end before telling anyone.
