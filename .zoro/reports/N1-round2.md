STATUS: done (bounce 1: typecheck fix proven)

Commits on zr/N1: 654a574 (scaffold), 5c65740 (typecheck fix). No AI credit lines.

## Bounce 1 fix
`typecheck` script is now `next typegen && tsc --noEmit` (Next 16.5 has `typegen`). Before, `LayoutProps` and `PageProps` types only existed after `next build`.

Proof, with `.next`, `next-env.d.ts` and `tsconfig.tsbuildinfo` deleted first:
```
> nimto@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
exit=0
```

## What changed (whole task)
Next.js 16.5 app (App Router, TS strict, Tailwind 4, ESLint, `src/`, npm). `parseHost` in `src/lib/host.ts`, `src/middleware.ts`, placeholder pages, 17 Vitest tests, `scripts/boot-check.mjs`, `.env.example`, `.gitignore` appended.

## Verified earlier (before the fix, unchanged by it)
- lint clean, test 17 passed, build compiled.
- `PORT=4312 node scripts/boot-check.mjs`: exit 0, all three checks PASS, no server left running.
- Dev on 4320: `ram-sita.localhost` shows "Wedding: ram-sita", `localhost` shows "Nimto".

I did not rerun `npm ci` or the full gate after the one-line script change. Only typecheck was rerun, as proven above.

## Boot-check choice
`parseHost` ignores the port on both host and root domain, because `NEXT_PUBLIC_*` is inlined at build time and an env var passed to `next start` would not reach the middleware.

## Assumed
- Invalid hosts also get the 404 page.
- `middleware.ts` kept as the brief says (Next 16 deprecates it for `proxy.ts`).

## Changed
- `package.json`: scripts, name `nimto`, vitest, `@types/node` ^24, typecheck uses typegen.
- `next.config.ts`: removed `cacheComponents` and `partialPrefetching`.
- `layout.tsx` and `globals.css`: stripped fonts and starter styling.
- `AGENTS.md`: scaffold-added, outside the brief's list.

## Noticed, not touched
- `proxy.ts` rename may matter for the Cloudflare phase.
- Git CRLF warnings on Windows, no `.gitattributes`.
- `next dev` rewrites `AGENTS.md`.

## Concerns
- The middleware has no unit tests, only the boot check.
- The boot check does not try a reserved or invalid subdomain.
