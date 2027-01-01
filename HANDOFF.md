# BS EXIMNEXUS project handoff

## Current purpose

Continue implementation of the user's latest authorized request. They asked to implement their live-site audit improvements, preserve the existing design and aesthetic, test desktop and mobile, deploy, and avoid unverified business details.

This file records the completed verification, fixes, unit tests, GitHub push status, and the remaining Vercel deployment step honestly.

## Repository and deployment

- Workspace (this machine): `C:\Users\SLAT\Documents\Projects\BS` (cloned from `https://github.com/atharvoid/BS.git`)
- Branch: `main` (tracking `origin/main`)
- GitHub remote: `origin`, repository `atharvoid/BS`
- Production branch: `main`
- Production URL: https://bs-eximnexus.vercel.app/
- Vercel project: `bs-eximnexus` (ID `prj_SsJehdlfFF895SG2smZqd2ykRVf0`, team ID `team_4LwRqT4bt8hUbgpCVBjPAQwO`, repository ID `1445888939`)
- Last verified production deployment: `2376991c5f7be5ef8e9b278c0cf7f83a094a75c6` (`Last-Modified: Mon, 28 Dec 2026 16:23:44 GMT` confirmed live).
- `927a6f1` and `c1199c2` are already on GitHub `main`.
- All regressions found during verification of `927a6f1` are now fixed, unit-tested, browser-verified, and pushed to GitHub `main` in this update.
- **Remaining step**: Trigger the Vercel production deployment for the latest `origin/main` commit and verify the live site. This machine has no Vercel CLI, no `VERCEL_TOKEN`, and no installed Vercel MCP plugin, so deployment could not be executed from here.

## User authorization

The user asked to implement improvements from a live desktop/mobile audit, test the result and deploy it, leaving client-verification dependent business details alone. They subsequently asked for an exhaustive Markdown handoff and to push all changes to GitHub. No unverified business registrations, claims, or client-dependent details were added or changed.

## Previous work already on GitHub main

Commit `2376991c5f7be5ef8e9b278c0cf7f83a094a75c6` includes:

- Natural Earth 1:50m Admin 0 borders. All 393 boundary paths, including enclosed borders, in warm bronze, clipped at the land mask and faded at the horizon.
- Rebuilt poster globe images, Open Graph art and live shader.
- Concise homepage and About positioning, client's original vision and commitments, FAQ with case-by-case terms, page metadata, route HTML and sitemap.
- A truthful WhatsApp prepared-vs-submitted status, prevention of duplicate background email while opening WhatsApp, preservation of email submission behavior.

Commit `927a6f1` added:

- Optional quick enquiry path, exact quantity/units, specifications, company, reference URL, optional phone, explicit Start over with confirmation, and CSS to hide the duplicate review summary.
- Category deep-link reset in `src/pages/Enquiry.tsx`.
- Static (non-sticky) mobile wizard footer controls, button natural height fixes, quick controls styles, and light-theme logo contrast rule.
- `ContactDock.tsx` quote bar category inheritance and tucking behavior.
- Mobile menu shortcuts (`How we work`, `FAQ`, `Contact`), footer `#contact` anchor, shorter craft pinned sequence (`72svh` per plate), shorter `RouteVeil` transitions, sound defaulting off with persisted opt-in, and updated privacy notice text.

## Fixes applied and verified in this turn

All fixes preserve the existing visual design and aesthetic (editorial cream/indigo paper, typography, bronze/gold tokens, dye vats, and globe):

- `src/components/enquiry-logic.ts` (new): extracted pure enquiry helpers (`EMPTY`, `briefItems`, `briefRows`, `whatsappText`, `emailPayload`, `locationErrors`, `contactErrors`, `resetDraftForCategory`, `quoteHrefForCategory`) so Node unit tests exercise the exact production logic.
- `src/components/EnquiryForm.tsx`:
  - Added `data-text-reveal="off"` on `<form className="form wizard">` so `TextTransitions` never hides or delays wizard buttons (fixes the desktop review `Send enquiry` button appearing invisible/faded right after advancing to review).
  - Fixed `location` step validation to collect and render inline errors (`aria-invalid`, `aria-describedby`, `<p className="field__error">`) for `location`, quick `specs`, and `reference` URL simultaneously instead of returning early on the first error.
  - Removed the trailing empty `<br />` on the review Contact row when phone is omitted.
  - Fixed `Start over` target step (`chooseCategory ? 'subject' : 'role'`).
- `src/pages/Enquiry.tsx`: reset draft using `resetDraftForCategory` keyed on `[linked, location.key, setDraft]` so re-entering a category deep-link clears extra categories even when the deep-linked category was already `subjects[0]`.
- `src/components/ContactDock.tsx`: stopped returning early when `#products` is absent, so `.hero__actions .btn`, `.vat__cta`, `.craft`, `.shade-card`, and `.buyer-faq` hide the mobile floating quote bar on `/about` as well as `/`.
- `src/components/SoundToggle.tsx`: changed `useSyncExternalStore` SSR fallback snapshot from `() => true` to `() => false` and updated comment to match default-off behavior.
- `src/enquiry-options.ts`: added `.ts` extension on `./content.ts` import so Node's test runner loads the module directly.
- `src/styles/brief.css`: changed light-theme header logo color from `#906915` (4.20:1 on `#f2ebdd`) to `var(--action-text)` (`#7a5f1c`, 5.09:1 WCAG AA).
- `src/styles/dyehouse.css`: set `--fg: var(--paper)` and `background: transparent; color: var(--paper)` on `.nav--open` so the sound toggle, theme toggle, and close button stay legible (13.14:1) on the indigo mobile drawer in light mode; set `.drawer .tlink { color: var(--paper); }` and removed the doubled underline on `.drawer .drawer__mail`.
- `scripts/enquiry-flow.test.mjs` (new): 6 unit tests covering optional phone validation, quick-path serialization (email + WhatsApp, omitting empty phone), guided-path serialization, simultaneous `locationErrors` validation, `resetDraftForCategory` (including re-entering first category with extras selected), and `quoteHrefForCategory`.

## Confirmed checks

- `npm run build` (`tsc --noEmit && vite build`): passed.
- `npm test`: **79/79 tests passed**, 0 failures, plus `stage-scope.mjs` PASS (68 files).
- `scripts/enquiry-delivery.check.mjs` against isolated mock-key build (`VITE_WEB3FORMS_KEY=arena-mocked-delivery-test` on `127.0.0.1:4395`): **9/9 scenarios passed** (`whatsapp`, `whatsapp-shortcut`, `accepted`, `storage-blocked`, `rejected`, `captcha-required`, `invalid-key`, `network-error`, `invalid-json`).
- Comprehensive Playwright Chromium audit against `127.0.0.1:4395` at `1440x900`, `375x667`, and `390x844` (zero real enquiries sent; all cross-origin requests blocked/mocked; zero console/page errors):
  - Light-theme logo contrast: **5.09:1** (`#7a5f1c` on `#f2ebdd`); dark-theme logo contrast: **10.23:1**.
  - Mobile drawer open contrast (`375x667` & `390x844`): nav, sound toggle, theme toggle, and email link all **13.14:1** on indigo, single underline on email.
  - Sound defaults off (`aria-pressed="false"`), opt-in persists across reload, muting persists.
  - Craft track height verified at `4 * 72svh` (`2592px` at `900px` viewport).
  - Route veil transitions cleanly and settles (`IN=380`, `HOLD=90`, `OUT=740`).
  - Quick enquiry skips guided questions (`Step 3 of 5`), shows all 3 inline errors simultaneously, rejects invalid reference URL, includes exact quantity/units, specs, reference link, and company in both mocked Web3Forms POST and intercepted WhatsApp draft while omitting empty phone, and sends 0 emails when opening WhatsApp.
  - Review Contact row has no trailing `<br>` when phone is empty; desktop side summary hidden on review step (`display: none`); desktop `Send enquiry` button renders at `opacity: 1` and `50.4px` height.
  - `Start over` cancel preserves answers; confirm clears draft and returns to step 1.
  - Deep-link category change and re-entering the first category after adding a second category both reset the draft to that single category.
  - Mobile `wizard__nav` is `position: static`; `Send enquiry` (`50.4px`) and `Open WhatsApp` (`50.4px`) buttons have natural heights; zero horizontal overflow on all tested routes and viewports.
  - Mobile menu shortcuts (`Products`, `About`, `How we work`, `FAQ`, `Contact`) land clear of the fixed nav; floating quote bar carries `?category=handicrafts` and hides when `.vat__cta`, `.craft`, or `.shade-card` is intersecting.
  - Privacy page lists optional fields and reference links.
  - Note: in the final audit script run, 59/60 passed; `desktop wa-chat tucked at #products` had a single smooth-scroll timing miss (`data-tucked=false` at 250ms) after passing in the two preceding runs, while `.craft`, `#faq`, `#contact`, and `/about .shade-card` all passed `data-tucked=true`.

## Remaining work

1. Connect Vercel (CLI, `VERCEL_TOKEN`, or the Vercel plugin/MCP integration) and deploy the latest `origin/main` commit to project `bs-eximnexus` (`prj_SsJehdlfFF895SG2smZqd2ykRVf0`, team `team_4LwRqT4bt8hUbgpCVBjPAQwO`, repo ID `1445888939`).
2. Poll deployment until ready, verify live headers (`Last-Modified` updated past `2026-12-28`), assets, and smoke-check live desktop & mobile layouts (without submitting real enquiries).
3. Record the final deployed commit hash in this file.

## Design and data constraints

- Preserve the site's original aesthetic: editorial cream/indigo paper, typography, gold/bronze accents, dye vats, and globe.
- Client-verification dependent business details were intentionally left untouched.


