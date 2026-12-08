# Nimto: MVP Plan

> **Nimto** (निम्तो, "invitation"). Wedding invitation websites for Nepal, with guest RSVP.
> Link format: `ram-sita.nimto.com`

---

## 1. Idea summary

- **The problem:** Nepali couples are moving from printed cards to digital invitations. They want one good-looking link they can send on WhatsApp, and they want to stop tracking RSVPs by calling relatives one by one.
- **The users:** the couple builds the site, and family members (for example a sibling) can help edit it and manage RSVPs. Guests view the site and RSVP without creating an account.
- **The core journey:** sign up → pick a template → fill in details and events → add photos → preview → publish to `name.nimto.com` → share on WhatsApp → guests RSVP → the couple sees who's coming to each event and exports the list.
- **How guests RSVP:** one public link for everyone. A guest enters their phone number, sees only the events their family is invited to, and replies per event (plus-ones, and meal choice if the couple turns it on). Only numbers on the couple's guest list can RSVP. Anyone else still sees the public page.
- **Language:** English and Nepali, with dates in both Bikram Sambat (BS) and AD.
- **Market:** Nepal only. India is out of scope.
- **Money:** freemium. There are 3 free templates and 2 paid templates at launch, with paid upgrades bought through eSewa or Khalti as a one-time payment per wedding.
- **Builder:** one full-stack developer using JavaScript, on free hosting tiers. Expect 100–1,000 weddings in the first year. There is no fixed deadline.

---

## 2. Honest review

### Strengths
- **A real habit change is already happening.** Digital invitations are trending in Nepal, so you're riding an existing wave rather than creating demand from nothing.
- **RSVP per event is a clear difference.** A Canva card or WhatsApp video can't tell a couple who is coming to Mehendi versus the Reception. That number saves real money on catering.
- **A Nepali-first product is hard for big global players to copy.** BS dates, Nepali language, Newari and other regional designs, and eSewa/Khalti are things Withjoy or Zola will never prioritise.
- **The link itself spreads the brand.** Every published site is seen by 200–500 guests, and each guest is a potential future couple, sibling or friend of one.
- **The technical shape is simple:** one app, one database, a wildcard subdomain. A solo developer can build this.

### Risks (and how to reduce each)

| Risk | Why it matters | How to reduce it |
|---|---|---|
| **Guests don't RSVP.** Many Nepali guests just show up, often with family. | If only 30% reply, the couple's numbers are wrong and RSVP feels broken. | Make RSVP one RSVP per family, take seconds (phone number, then Yes/No per event), show a "not replied yet" list, and offer one-tap WhatsApp reminders. Keep the site useful (map, times, dress code) even without replies. |
| **"Free tier only" has limits.** | Supabase's free plan pauses projects after a week of no activity and has 1 GB of file storage. Vercel's free plan doesn't allow commercial use. | Store photos on Cloudflare R2 (10 GB free, no download fees). Host on Cloudflare, whose free plan allows commercial use. Run a free uptime ping so Supabase never goes idle. Budget about NPR 1,500 a year for the domain. |
| **eSewa and Khalti need a registered business** (PAN/VAT) before going live. | No registration means no revenue, and your success goal depends on revenue. | Start registration now. Build payments in test mode in parallel. Launch with free templates first if registration is slow. |
| **Photos are heavy on mobile data.** | Guests open the link on 4G in a hall. A slow page means nobody RSVPs. | Compress every photo in the browser before upload (WebP, max 1600 px, about 200 KB), lazy-load the gallery, and cap photos at 2 free (cover + one moment) and 1-10 gallery photos plus the cover on paid. |
| **Phone-number lookup can be guessed.** | Someone could try numbers to see who is invited or RSVP for someone else. | Rate-limit lookups, add Cloudflare Turnstile (free bot check), show only first names after lookup, and log changes so the couple can see who edited an RSVP. |
| **Guest phone numbers are personal data.** | Nepal's Individual Privacy Act 2075 (2018) applies. Leaks damage trust. | Lock every row to its wedding with database rules (Supabase Row Level Security). Never expose phone numbers on the public page. Let couples delete everything, and auto-delete guest data 6 months after the wedding. |
| **Five templates is a lot for one builder.** | Each one-off template doubles the bugs. | Build one shared layout system. A template is a "theme file" (fonts, colours, decorations, section order), not a separate website. |
| **Copying a template found online.** | Selling a copy of someone's paid design is copyright infringement. | Use found designs only as inspiration (mood, structure, motion type). Rebuild them with Nimto's own fonts, colours and Nepali motifs. |
| **Too much scope.** | It delays launch, and wedding seasons don't wait. | Respect the Won't list. Launch with 5 real beta couples before adding anything new. |

### Open questions
1. **Domain:** is `nimto.com` available? If not: `nimto.app`, `nimto.page` or `nimto.com.np`. Also check Facebook, Instagram and TikTok handles.
2. **Business registration:** how long will PAN/VAT plus eSewa and Khalti merchant approval take for you?
3. **Price:** test NPR 999 against NPR 1,499 with the first couples. Ask what they paid for printed cards.
4. **Paid template #2:** waiting for the design you'll send as inspiration.
5. **Free guest cap:** is 150 families right? Check against real guest-list sizes from beta couples.
6. **Data retention:** is auto-deleting guest data 6 months after the wedding acceptable, or should couples be able to keep it longer?

---

## 3. MoSCoW feature list

### Must have

| # | Feature | Why |
|---|---|---|
| M1 | Couple sign-up and login (email magic link + Google) | A couple needs an account to own and edit their site. |
| M2 | Wedding details: names, date (BS + AD), city, venue, Google Maps link, contact number | This is the core content of every invite. |
| M3 | Events (Haldi, Mehendi, Wedding, Reception and others), each with date, time, venue and dress code | Nepali weddings run over several days. |
| M4 | Story and info blocks (travel, hotel, FAQ, gifts) as simple text sections | One reusable block covers all of these. It's cheap and guests expect it. |
| M5 | Cover photo and gallery, compressed automatically, capped at 2 free (cover + one moment) and cover + 1-10 gallery photos paid | Photos sell the site. Compression keeps it fast and inside the free storage limit. |
| M6 | 3 free templates, switchable at any time without losing content | This is the product promise. |
| M7 | Preview, then publish to `name.nimto.com`, with a check that the name is free | Without the link there is no product. |
| M8 | Guest list: add families with phone numbers and choose which events each is invited to | The phone-lookup RSVP depends on it. |
| M9 | Guest RSVP: enter phone, see invited events, Yes/No per event, plus-ones, optional meal choice | This is the other half of the core journey. |
| M10 | RSVP dashboard: counts per event, "not replied yet" list, CSV export | This is how the couple knows who's coming. |
| M11 | Guest page in English and Nepali, BS + AD dates, mobile-first, fast on 4G | This is the audience's language and calendar, and guests use phones. |
| M12 | WhatsApp sharing: share button with a ready-made message, one-tap reminders per family, and a link preview with the couple's photo | WhatsApp is the only way invites travel. Reminders are how RSVP rates go up. *(Moved up from Should.)* |

### Should have

| # | Feature | Why | In v1? |
|---|---|---|---|
| S2 | Family co-editors (invite by email, same access as the couple) | Families plan weddings together. | **Yes** |
| S3 | 2 premium templates + one-time payment via eSewa / Khalti, which unlocks premium features | Your success goal is paying couples. | **Yes** |
| S4 | Import guests from CSV or Excel | Typing in 300 families is painful, but it can be done. | After launch |
| S5 | Guests can change their RSVP, and the couple can set an RSVP deadline | Plans change, and caterers need a final number. | After launch |
| S6 | "Add to calendar" and "Get directions" buttons on each event | Small effort, real help for guests. | After launch |

### Could have
- Background music (paid)
- Countdown to the wedding day
- Guestbook for wishes
- QR code for printed cards
- Page-view counts ("142 people opened your invite")
- More regional templates: Mithila, Tharu, hill wedding
- Typing help for Nepali, including conversion from the Preeti font

### Won't have (for now)
- **Anything for India** (Hindi, Razorpay, Indian styles): you decided this.
- **Custom domains** (`ram-sita.com`): hard on free hosting, and subdomains cover the need.
- **Automatic SMS or WhatsApp sending:** costs money per message and needs WhatsApp business approval.
- **Password-protected sites:** you chose always public.
- **Drag-and-drop page builder:** a form plus templates is easier to build and to use.
- **Planner or printer accounts managing many weddings:** a different business.
- **Collecting gift money online:** brings legal and payment-licence problems.
- **Video uploads and a native mobile app:** storage cost and build time are too high for v1.

---

## 4. MVP scope

**Version 1 ships:** M1–M12, plus S2 (co-editors) and S3 (2 premium templates and payments).

**Templates at launch:**

| Template | Tier | Feel |
|---|---|---|
| **Sindoor** | Free | Traditional: red, marigold and gold, printed-card style |
| **Lokta** | Free | Modern minimal: handmade-paper calm, editorial |
| **Janti** | Free | Playful: illustrated procession, prayer-flag colours |
| **Dabu** | Paid | Newari: carved-window frames, brick and wood |
| **Paid #2** | Paid | Based on the design you'll send (rebuilt in Nimto's own style) |

**Free vs paid:**

| | Free | Paid (one-time, about NPR 999–1,499) |
|---|---|---|
| Templates | 3 | All 5 |
| Photos | 2 (cover + 1 moment) | cover + 1-10 gallery |
| Guest families for RSVP | 150 | Unlimited |
| "Made with Nimto" footer | Shown | Removed |
| Background music | No | Yes (once built) |

**What success looks like:**
- **Main goal:** more than **20 paying couples**.
- **Early signals to watch:**
  - At least 60% of couples who sign up publish a site.
  - At least 50% of invited families RSVP on an average wedding.
  - At least 1 in 10 published sites leads to a new sign-up (track "Made with Nimto" clicks).

---

## 5. Tech stack options

All three use JavaScript/TypeScript (TypeScript is JavaScript with types; worth using, but optional).

### Option A: Next.js + Supabase + Cloudflare R2, hosted on Cloudflare
- **App:** Next.js (App Router), deployed to Cloudflare Workers with the OpenNext adapter (`@opennextjs/cloudflare`)
- **Database + Auth:** Supabase (Postgres, Auth, Row Level Security)
- **Photos:** Cloudflare R2
- **Subdomains:** wildcard `*.nimto.com` route to the Worker. Next.js middleware reads the subdomain and loads that wedding.
- **Payments:** eSewa ePay v2 and Khalti KPG v2, verified on the server
- **Good for:** the biggest ecosystem, the most tutorials, easy hiring later. Supabase gives auth and per-couple security rules ready-made.
- **Trade-offs:** running Next.js on Cloudflare needs an adapter, which adds some setup friction. Supabase's free plan pauses when idle (fix: an uptime ping).
- **Scaling path:** upgrade Supabase to Pro (about $25/month) when you pass the free limits. Everything else scales without changes.
- **Cost:** free, apart from the domain.

### Option B: SvelteKit (or Astro) + Cloudflare D1 + R2, all on Cloudflare
- **App:** SvelteKit on Cloudflare Workers
- **Database:** Cloudflare D1 (SQLite), with Drizzle ORM
- **Auth:** Better Auth
- **Photos:** R2
- **Good for:** everything on one free provider, very fast pages, the smallest page size for guests on 4G.
- **Trade-offs:** you assemble more yourself (auth setup, per-wedding access checks in code rather than database rules). D1 is younger than Postgres, and there are fewer tutorials.
- **Scaling path:** D1 handles this size easily. Move to Postgres only if you need complex reporting.
- **Cost:** free, apart from the domain.

### Option C: Next.js + Supabase on Vercel
- The simplest setup: Vercel and Next.js are made by the same company, and wildcard domains take a few clicks.
- **Trade-off:** Vercel's free (Hobby) plan **doesn't allow commercial use**. Once you charge couples, you need Pro (about $20/month). It's fine for building and beta testing, but not for a paid launch on a free budget.

### bhai leans toward **Option A**
Next.js and Supabase give a solo builder the most ready-made pieces: login, database security rules that keep each couple's guest list private, and plenty of help online when you're stuck. Hosting on Cloudflare keeps it free for commercial use, and R2 removes the photo-storage limit, which is the first one you'd hit. If the OpenNext setup gets painful, you can develop on Vercel and deploy to Cloudflare, or switch to Option C once revenue covers $20/month.

### Key building blocks (whichever option)

| Need | Choice |
|---|---|
| BS ↔ AD dates | An npm package such as `nepali-date-converter` (check how well it's maintained before choosing) |
| Translations | `next-intl` (Option A) or a simple JSON dictionary of English and Nepali strings |
| Image compression | `browser-image-compression` in the browser before upload |
| Forms + validation | React Hook Form + Zod |
| Bot protection | Cloudflare Turnstile on the RSVP lookup |
| Link-preview images | Generated per wedding (`next/og` or a pre-made template image) |
| Errors | Sentry free plan |
| Analytics | PostHog or Plausible (free plan or self-hosted) |
| Email (co-editor invites, receipts) | Resend free plan |

### Core data model (simplified)

```
users            id, email, name
weddings         id, subdomain (unique), template_id, status (draft/published),
                 is_paid, couple names, date_ad, city, venue, map_url, contact,
                 language_default, meal_choice_enabled
wedding_members  wedding_id, user_id, role (owner/editor)
events           id, wedding_id, name, starts_at, venue, map_url, dress_code, sort
sections         id, wedding_id, type (story/travel/hotel/faq/gifts), title, body_en, body_ne
photos           id, wedding_id, kind (cover/gallery), r2_key, width, height, sort
families         id, wedding_id, name, phone (unique per wedding)
family_events    family_id, event_id               ← which events they're invited to
rsvps            family_id, event_id, attending, guest_count, meal_pref, updated_at
payments         id, wedding_id, provider (esewa/khalti), amount, status, ref
```

**Scaling principles:**
- Keep it **one app**, not many services.
- **Publishing is a database flag, not a deploy.**
- Cache published pages at Cloudflare's edge and clear the cache when the couple republishes.
- Add a database index on `weddings.subdomain` and `families(wedding_id, phone)`, the two lookups that happen most.

---

## 6. Design direction

Nimto has **two design layers**:
1. **The Nimto brand:** landing page, editor and dashboard. The couple sees these.
2. **The wedding templates:** the guest page. 200–500 guests see each one.

### 6.1 Nimto brand

- **Concept:** *printed card, handmade paper, festive restraint.* The editor should feel like opening a beautiful nimto, not like using SaaS software.
- **Typography:**
  - **Display: Eczar.** It has Devanagari and Latin in one family, with strong character for both scripts.
  - **Body and UI: Anek Devanagari.** It's highly readable in both scripts and comes in variable weights.
  - **Size scale:** 14 / 16 / 20 / 28 / 40 / 56 px.
- **Colour:**

| Name | Hex | Role |
|---|---|---|
| Lokta | `#F6F0E4` | Page background (handmade-paper tone) |
| Patra | `#FFFFFF` | Cards, editor panels |
| Masi (ink) | `#231A16` | Body text (contrast on Lokta about 15:1) |
| Sindoor | `#B3122E` | Primary buttons and links (white text on it about 7:1) |
| Sayapatri (marigold) | `#E89B0C` | Decoration only, never text (fails contrast on light backgrounds) |
| Pati (leaf) | `#2F6B4F` | Success, "attending" |

  These colours come from real Nepali printed invitations (red, marigold, paper) rather than a trend. To avoid the generic "cream + terracotta" look, keep the editor mostly **white** (Patra) and save Lokta for the landing page and empty states.

- **Layout:**
  - **Landing page hero:** a real phone showing a real sample wedding site (`ram-sita.nimto.com`), with a short scroll through its events and RSVP. Show the product, not icons.
  - **Editor:** form on the left, live phone preview on the right (on mobile, a "Preview" tab). Sections follow the wedding's order: Couple → Events → Photos → Story & info → Guests → Publish.
  - **Dashboard:** one card per event with a large "attending" number, then a "Not replied yet" list with WhatsApp reminder buttons. That list is the most-used screen, so make it the clearest.

### 6.2 Templates

Each template is a theme file on the shared layout system. Every template has the same sections: Hero → Events → Story → Gallery → Info → RSVP.

| Template | Fonts | Colours | Signature detail |
|---|---|---|---|
| **Sindoor** (free) | Rozha One + Martel | Sindoor `#B3122E`, Marigold `#F2A007`, Gold `#C8A24A`, Ivory `#FBF6EC`, Ink `#2A1A14` | Marigold garland border at the top of the hero; gold-foil-style rules between events |
| **Lokta** (free) | Tiro Devanagari Hindi + Anek Devanagari | Paper `#F3EEE4`, Ink `#1F1D1A`, Stone `#8A8178`, Dhaka maroon `#7A1F2B` | Paper-fibre texture, lots of white space, large serif names, one maroon accent |
| **Janti** (free) | Kalam + Mukta | Prayer-flag blue `#2E6FD8`, red `#D93A3A`, green `#2E9E5B`, yellow `#F2C230`, cream `#FFF8EC` | Illustrated janti band and doli scrolling across the hero |
| **Dabu** (paid) | Laila + Hind | Brick `#9C3D25`, Carved wood `#4A2C1D`, Gold `#D4A43A`, Lime-wash `#F7F1E6` | Events framed in a carved Newari window (*ankhijhyal*) outline |
| **Paid #2** | Set when the design arrives | Set when the design arrives | Rebuilt from your inspiration, in Nimto's style |

All the fonts above are free on Google Fonts and support Devanagari. **Load only the fonts a template uses, and only the weights it needs.**

### 6.3 Motion and 3D

- **One signature moment: the card opening.** When a guest opens the link, a paper card or envelope opens (a CSS 3D transform, about 1.2 seconds) and reveals the couple's names. Tapping skips it. It's turned off when `prefers-reduced-motion` is set.
- **Premium only:** gentle falling marigold petals on the hero (a small canvas script under 5 KB that stops after 6 seconds).
- **No Three.js or Spline on guest pages.** Guests are on 4G in wedding halls, so speed beats spectacle. If you want 3D, put it on the Nimto landing page only (for example a 3D card that rotates on scroll), lazy-loaded with a static image first.
- **Motion that explains:** the RSVP Yes button animates into the attending count, and the dashboard numbers count up.

### 6.4 References worth studying

- **Withjoy (withjoy.com):** RSVP per event and how they ask for plus-ones step by step.
- **Paperless Post:** the envelope-opening moment, which is the feeling to aim for, done lighter.
- **Zola:** guest-list management and how the "not replied" view nudges couples.
- **Real Nepali printed nimto cards:** collect 10–20 from friends and family. Their colours, motifs and wording ("शुभ विवाह", "सपरिवार") are your best design source.

### 6.5 Avoid list
- Inter or a system font as the only font (it signals that nobody chose)
- Purple-to-blue gradients and gradient headline text
- A hero with three equal feature cards and icons on the landing page
- Stock "Indian wedding" photos. Use real (permitted) Nepali couple photos or illustration.
- Generic copy like "Create stunning invitations". Use specific copy instead, for example: "Your nimto, one link. Know who's coming to each ceremony."
- Mandalas or gold patterns behind body text (hurts readability)
- Grey, low-contrast body text

---

## 7. Build plan

Each phase leaves something working that you can test. The core journey works end to end by the end of Phase 4.

### Phase 0: Foundations
- **Goal:** the subdomain trick works.
- **Build:**
  - Buy the domain and move DNS to Cloudflare.
  - Add a wildcard `*.nimto.com`.
  - Create the Next.js app, Supabase project and R2 bucket.
  - Write middleware that reads the subdomain.
  - Deploy to Cloudflare.
- **Done when:** visiting `anything.nimto.com` shows "Wedding: anything", and `nimto.com` shows the landing placeholder.

### Phase 1: Couple account + wedding details
- **Goal:** a couple can enter all their content.
- **Build:**
  - Auth (M1) and the database tables with Row Level Security.
  - Wedding details with BS ↔ AD dates (M2), events (M3), story and info blocks with English and Nepali fields (M4).
  - Autosave.
- **Done when:** a test couple can log in, fill in everything, log out, and find it all still there. A second account can't see the first couple's data.

### Phase 2: Template engine + publish
- **Goal:** the content becomes a live website.
- **Build:**
  - The shared layout system.
  - The **Lokta** template first (simplest), then **Sindoor** and **Janti** (M6).
  - English/Nepali toggle on the guest page (M11).
  - Preview, subdomain claim and the Publish button (M7).
  - Edge caching.
- **Done when:** a couple publishes and `ram-sita.nimto.com` loads in under 2 seconds on throttled "Fast 4G" in Chrome DevTools, in both languages, with all 3 templates switchable.

### Phase 3: Photos
- **Goal:** sites look personal.
- **Build:**
  - Compression in the browser, then upload to R2 (M5).
  - Cover photo and gallery with reordering.
  - Lazy-loading.
  - Photo caps.
- **Done when:** a 12 MB phone photo uploads as about 200 KB, and a 10-photo gallery doesn't slow the first screen.

### Phase 4: Guests + RSVP (core journey complete)
- **Goal:** the full loop works.
- **Build:**
  - Guest families with event invitations (M8).
  - Phone lookup with rate limiting and Turnstile.
  - Per-event RSVP (M9).
  - Dashboard with counts, the "not replied" list and CSV export (M10).
  - WhatsApp share and reminder links, and the link-preview image (M12).
- **Done when:**
  - A real test with 10 friends works end to end: the couple adds them, shares on WhatsApp, the friends RSVP on their phones, and the dashboard counts are correct.
  - A number that isn't on the list can't RSVP.

### Phase 5: Co-editors
- **Goal:** family can help.
- **Build:** invite by email (S2), a `wedding_members` role check on every action, and an activity log for RSVP edits.
- **Done when:** an invited sibling can edit events and guests but can't delete the wedding, and a removed editor loses access immediately.

### Phase 6: Premium + payments
- **Goal:** Nimto can earn money.
- **Build:**
  - The **Dabu** template and **Paid #2** template.
  - eSewa and Khalti checkout with server-side verification (S3).
  - Paid feature checks (templates, photo cap, guest cap, footer).
  - Receipt email.
- **Done when:**
  - A test-mode payment in both gateways unlocks premium.
  - A cancelled or fake payment unlocks nothing.
  - The payment is stored with its gateway reference.

### Phase 7: Beta with real couples
- **Goal:** learn before launch.
- **Build:** nothing new. Onboard **5 real couples** with upcoming weddings for free, and watch them use it (sit with them if you can).
- **Done when:**
  - 5 sites are published and real guests have RSVPed.
  - You've fixed the top 5 problems they hit.
  - You know the RSVP reply rate and what price they'd pay.

### Phase 8: Public launch
- **Goal:** open the doors.
- **Build:**
  - Landing page with real beta sites (with permission).
  - Privacy policy and terms.
  - Turn on live payments.
  - Launch posts on Facebook, Instagram and TikTok, timed before a wedding season (roughly Mangsir–Magh or Baisakh–Jestha).
- **Done when:** the launch checklist below is complete and the first stranger publishes a site.

---

## 8. Launch checklist

**Domain and hosting**
- [ ] `nimto.com` (or chosen domain) registered, DNS on Cloudflare, wildcard `*.nimto.com` working
- [ ] HTTPS on the root domain and on every subdomain
- [ ] Reserved subdomains blocked (`www`, `app`, `admin`, `api`, `mail`, `help`, rude words)
- [ ] Uptime ping keeping Supabase awake, plus uptime alerts (for example UptimeRobot, free)

**Data and security**
- [ ] Row Level Security on every table, tested with two accounts
- [ ] Phone numbers never appear in the public page's HTML or API responses
- [ ] Rate limit + Turnstile on RSVP lookup
- [ ] Secrets only in environment variables, none in the code repository
- [ ] Daily database backups confirmed, and one restore tested
- [ ] Couple can delete their wedding and all guest data. Auto-delete 6 months after the wedding is scheduled.

**Payments**
- [ ] Business registered (PAN/VAT), eSewa and Khalti merchant accounts live
- [ ] Payment verified on the server, never trusting the browser's "success" redirect
- [ ] Tested: success, cancel, failure, double-click, refund process written down

**Quality**
- [ ] Tested on a low-end Android phone on mobile data, plus iPhone Safari
- [ ] Nepali text renders correctly in all 5 templates (no broken conjunct letters)
- [ ] BS dates checked against a printed patro for 5 random dates
- [ ] Accessibility basics: contrast passes, buttons work with large text, images have alt text, reduced motion respected
- [ ] Sentry error tracking and analytics events: sign-up, publish, RSVP, payment

**Sharing and SEO**
- [ ] Link preview in WhatsApp shows couple photo, names and date. Tested by actually sending it.
- [ ] Landing page title, description and social image set
- [ ] Wedding sites set to `noindex` by default (public but not on Google, which protects couples' privacy)

**Legal and support**
- [ ] Privacy policy (what you store, why, how long, how to delete) in English and Nepali
- [ ] Terms of service, including a no-refund-after-publish rule (or your chosen refund policy)
- [ ] Support contact (WhatsApp Business number or email) shown in the editor
- [ ] Short help guide: "How to add guests", "How to share on WhatsApp", "How to pay"
