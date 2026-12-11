# Payments (eSewa and Khalti)

One payment of Rs 1499 sets one wedding's `is_paid`: every premium design and the 10-photo gallery.
Only the wedding's owner can pay.

## Read this before switching it on in production

In **test mode**, eSewa's test account is public (below). If the production Worker has
`PAYMENT_CONFIRM_SECRET` set while eSewa is still in test mode, **anyone who knows those test credentials can
unlock premium without paying**. Until you go live, either set the secret on your own machine only, or accept that.
With no `PAYMENT_CONFIRM_SECRET`, the editor shows no payment buttons at all.

## Setup

1. **Database.** Supabase > SQL Editor > run `supabase/migrations/0014_payments.sql`.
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
| `PAYMENT_CONFIRM_SECRET` | none | Required. Without it there are no buttons. |
| `ESEWA_MODE` | `test` | `test` or `live` |
| `ESEWA_PRODUCT_CODE` | `EPAYTEST` | Required in live |
| `ESEWA_SECRET_KEY` | eSewa's public test key | Required in live; a Worker secret |
| `KHALTI_MODE` | `test` | `test` or `live` |
| `KHALTI_SECRET_KEY` | none | A Worker secret. The Khalti button appears only when it is set. |

## Testing

**eSewa** (from developer.esewa.com.np/pages/Epay):
eSewa ID `9711111111` (or `...2`, `...3`), password `Test@123`, MPIN `1122`, token `123456`.

**Khalti**: sign up at https://test-admin.khalti.com/#/join/merchant (admin OTP `987654`), copy the test secret key
and set it as `KHALTI_SECRET_KEY`. Pay with Khalti ID `9800000000`–`9800000005`, MPIN `1111`, OTP `987654`.

## How a payment goes

1. The editor's button calls a Server Action. `start_payment` writes a `pending` row with the price.
2. The browser goes to eSewa (a signed form post) or Khalti (the `payment_url` from `initiate`).
3. The way back (`/api/payments/esewa/success`, `/api/payments/khalti/return`, or `/api/payments/check/<ref>`)
   asks eSewa's status API or Khalti's lookup. Only a completed payment of the full amount calls
   `confirm_payment`, which marks the row and the wedding paid.
4. The couple lands back on the editor with "successful", "cancelled", "failed" or "pending, check again".

## If someone paid but is not unlocked

This happens if they closed the tab before coming back. Find the row:

```sql
select ref, provider, status, created_at from public.payments
where wedding_id = (select id from public.weddings where subdomain = 'their-subdomain') order by created_at desc;
```

Then open `https://nimto.yanish.com.np/api/payments/check/<ref>`. It asks the provider and unlocks only if the
money really arrived. Nothing checks by itself yet.

Refunds do not lock a wedding again; set `is_paid = false` by hand.

## Going live

1. Get a merchant product code and secret key from eSewa, and a live secret key from https://admin.khalti.com.
2. `npx wrangler secret put ESEWA_SECRET_KEY`, `ESEWA_PRODUCT_CODE`, `KHALTI_SECRET_KEY`.
3. Set `ESEWA_MODE=live` and `KHALTI_MODE=live` the same way.
4. Remove test rows if you like (`delete from public.payments;`), and set `is_paid = false` on weddings that were
   unlocked with test money.
5. Make one small real payment end to end before telling anyone.
