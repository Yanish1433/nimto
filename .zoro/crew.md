# Crew file: Nimto

## Captain's goal
"my mate build this project": build Nimto, the wedding invitation website builder for Nepal described in `nimto-mvp-plan.md`. Phase by phase; report after Phase 0.

## Roster
| Name (Herdr agent) | Role | Model | Lifetime | Notes |
|---|---|---|---|---|
| (this session) | First mate | captain's session model | voyage | plans, lints briefs, verifies, reports |
| zr-<ID> | Crewmate (skilled) | sonnet | one task | default for build tasks |
| zr-<ID> | Crewmate (routine) | haiku | one task | mechanical moves only |
| zr-<ID>-check | Checker (`judgment`) | opus | one question | fresh, closed after; never haiku |

Machine: 7.6 GB RAM, crew cap 1 (`.zoro/machine.json`). One crewmate at a time.

## Stack and tools
- Next.js (App Router, TypeScript, strict) + Tailwind CSS, npm. Target host: Cloudflare Workers via `@opennextjs/cloudflare` (later phase).
- Supabase (Postgres, Auth, RLS) later: until the captain creates a project, data goes through a small data-layer interface with an in-memory/sample implementation.
- Vitest for unit tests. Fonts from Google Fonts via `next/font`.
- Subdomains: middleware reads the host. Locally `<slug>.localhost:3000` is a wedding, `localhost:3000` is the Nimto site. Root domain from env `NEXT_PUBLIC_ROOT_DOMAIN` (default `localhost:3000`).

## Quality bar
- Follows section 6 of `nimto-mvp-plan.md` exactly: named fonts, hex colours and their roles, the avoid list. No Inter-only UI, no purple gradients, no three-equal-cards hero, no grey low-contrast text.
- Guest pages are mobile-first and light: they must load fast on 4G. No Three.js on guest pages. Respect `prefers-reduced-motion`.
- English and Nepali (Devanagari) text both render correctly.
- Gate green: lint, typecheck, unit tests, build, boot check.
- No secrets in the repo. `.env*` files are never committed (only `.env.example`).

## Protected files
Mirrored in `.zoro/protected.txt`.
- nimto-mvp-plan.md, README.md, ARCHITECTURE.md
- .zoro/crew.md, .zoro/profile.json, .zoro/authority.json, .zoro/protected.txt, .claude/settings.json

## Decisions (dated)
- 2026-12-06: Commits use the captain's Gmail ("Keep my Gmail"). Private pattern: the captain's name only (the Gmail can't be one, the push hook checks author email).
- 2026-12-06: Private GitHub repo Yanish1433/nimto created (captain: "now check", after installing gh).
- 2026-12-06: Build first with a placeholder data layer; connect Supabase later ("Build first, connect later").
- 2026-12-06: Phase 0, then report ("Phase 0, then report").

## Open questions
- Domain: nimto.com availability / purchase (captain).
- Supabase project and keys (captain, when ready).
