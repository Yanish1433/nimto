# N3, change 1: host layout (the captain decided, 2026-12-06)

The captain's portfolio lives at `yanish.com.np` and `www.yanish.com.np`, and the domain's DNS is already on Cloudflare. The captain chose this layout:

```
yanish.com.np            → portfolio (NOT served by our Worker)
www.yanish.com.np        → portfolio (NOT served by our Worker)
nimto.yanish.com.np      → Nimto app (landing now, editor later)
<slug>.yanish.com.np     → a wedding (or 404)
```

This replaces spec 2's routes and the earlier "leave routes out" note. It also lifts the ban on changing `src/lib/host.ts` and its tests, for this change only.

1. **Two settings.** `NEXT_PUBLIC_ROOT_DOMAIN` is the domain weddings hang off (`yanish.com.np`). A new `NEXT_PUBLIC_APP_HOST` is the host that serves the app (`nimto.yanish.com.np`); when it is unset it defaults to the root domain, so localhost and the boot check keep working unchanged.
2. **`parseHost`.** The host equals the app host → `app`. The bare root domain, when it is not the app host → `invalid` (the portfolio is never ours). A one-level subdomain of the root, valid slug, not reserved → `wedding`. Add `nimto` to the reserved list (a wedding called `nimto` must never exist). Keep every existing test passing and add cases for the new layout (app host, bare root when it differs from the app host, `www`, `nimto` as a slug, a wedding slug, with ports). Keep `parseHost` pure: pass the app host in as an argument, don't read env inside it.
3. **`wrangler.jsonc`.** Routes `nimto.yanish.com.np/*` and `*.yanish.com.np/*` (zone `yanish.com.np`), vars for both settings. In the report, warn that `*.yanish.com.np/*` also matches `www`: the captain must add Worker-route exclusions in the dashboard for `www` and every other subdomain the portfolio already uses (more specific routes set to "None"), or the portfolio breaks. Note too that a wildcard DNS record `*` (proxied) is needed, and that explicit records such as `www` keep their own targets.
4. **Landing link.** The sample link is `<protocol>://ram-sita.<root domain>` (http on localhost roots, https otherwise).
5. Update the go-live steps in your report for this layout. The step "change nameservers" is not needed: DNS is already on Cloudflare.

Run the gate steps and the local preview again after this change, and paste them.
