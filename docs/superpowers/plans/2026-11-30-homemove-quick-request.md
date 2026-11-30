# HomeMove Quick Request Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Anyone can request a house move from a short public web page without an account. The request lands in admin Moves, the home visit is shown as 10,000 RWF paid on site, and a 30-minute online meeting can be booked on Calendly.

**Architecture:** The backend gets a public `POST /api/moves/quick` that saves a guest MoveRequest (no userId, text-only addresses). The static landing site gets a `move/index.html` page that posts to it. Admin shows guest tags. The app and site replace the "free visit" wording.

**Tech Stack:** Node/Express/Mongoose with node:test + supertest (backend); static HTML/CSS/vanilla JS with i18n.js (landing); React + TS + Vite (admin); Expo React Native i18n files (app).

**Spec:** `docs/superpowers/specs/2026-11-30-homemove-quick-request-design.md` (mota.africa repo)

**Repos / worktrees (each from its default branch, branch name `claude/homemove-quick-20261130`):**
- Backend: `~/mota-be-quick` from `mota-be-v1-0-0-1` origin/main
- Landing: `~/mota-quick-move` (already on `claude/quick-move-20261130`)
- Admin: `~/mota-admin-quick` from `mota-admin-web-app` origin/main
- App: `~/mota-app-quick` from `Mota-Digital` origin/master

## Global Constraints

- Visit fee copy (EN): "Visit my home: 10,000 RWF, paid to our supervisor after the check-up". RW: "Gusura iwawe: 10,000 RWF, wishyura umugenzuzi wacu nyuma yo kureba".
- Online meeting copy (EN): "Online meeting: 30 min video call to ask questions and show us your home". No price shown.
- Calendly URL: `https://calendly.com/tiangroupinnovation/30min`, params `name`, `email` (only if given), `a1` = request ref.
- Phones: calls `0733 700 075` (`tel:+250733700075`), WhatsApp only `0791 364 641` (`https://wa.me/250791364641`).
- The word "free" must not describe the home visit anywhere.
- No payment is taken or tracked online.
- Confirmation copy: "Request {ref} received. We'll call you on {phone} to confirm the price." No promised call-back time.
- Guest phone: Rwanda mobile only, `/^(?:\+?250|0)7[2389]\d{7}$/` after removing spaces.
- Email is optional and must match `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` when given.

## Review Focus

1. Staff status changes on a guest move (no userId) must not crash or create a Notification with a null userId. Test in Task 2.
2. A guest move in the admin list or detail has no coordinates. It must render without a map link and must not show "NaN" anywhere. Test or check in Task 4.
3. A double-click on "Send my request" must not create two requests. Disable the button while sending. Test in Task 3.
4. The same phone sending a 4th open guest request gets a clear 429 message, not a 500. Test in Task 1.
5. The API is down or the CORS check fails on the page. Show "Couldn't send. Please send it on WhatsApp instead" with the prefilled WhatsApp link. Test in Task 3.

---

### Task 1: Backend guest model + `POST /api/moves/quick`

**Files:**
- Modify: `models/MoveRequest.js` (userId not required; stop lat/lng not required; add fields)
- Modify: `services/movingService.js` (add `readQuickInput`, `createQuick`; `EXTRAS.visitFee = 10000`; free-visit wording)
- Modify: `routes/movingRoutes.js` (public route with its own rate limit)
- Modify: `config/corsOrigins.js` (add `https://mota.africa`, `https://www.mota.africa`)
- Test: `tests/moving-quick.test.js`

**Interfaces:**
- Produces, on MoveRequest:
  - `guest: { name: String, email: String }` (default empty)
  - `channel: { type: String, enum: ["app", "web_quick"], default: "app" }`
  - `onlineMeeting: { type: Boolean, default: false }`
  - `userId` is required only when `channel !== "web_quick"`.
  - `stop.latitude` and `stop.longitude` are optional, with `default: null`.
- Produces `createQuick(body, { ip }) -> Promise<MoveRequest>` and the route `POST /api/moves/quick`.
  - Request body: `{ name, phone, email?, from, to, homeSize, moveDate?, check: "none"|"home_visit"|"online_meeting", truckKey?, notes?, source?, campaign?, website? }`. `from` and `to` are strings; `website` is the honeypot.
  - Response 201: `{ data: { ref, estimate: { min, max }, check } }`.
- Quick-route home sizes: `few_items | one_bedroom | two_bedroom | four_plus | office`. These are existing HOME_SIZES values: "Studio / 1 bedroom" maps to `one_bedroom` and "2–3 bedrooms" to `two_bedroom`.

- [ ] **Step 1: Write failing tests** in `tests/moving-quick.test.js`, following the harness in `tests/moving.test.js`:
  - `quick request without login saves a guest move`: POST `{ name:"Aline", phone:"0788123456", email:"aline@example.com", from:"Kicukiro, near Sonatubes", to:"Kimironko market", homeSize:"two_bedroom", check:"none" }` returns 201 and `data.ref` matches `/^HM-[0-9A-F]{6}$/`. The DB doc has `userId === null`, `channel === "web_quick"`, `guest.name === "Aline"`, `guest.email === "aline@example.com"`, `from.name === "Kicukiro, near Sonatubes"`, `from.latitude === null`, `contactPhone === "+250788123456"` (normalised), `source === "website"` and `status === "requested"`. `data.estimate` is `{ min: 100000, max: 170000 }` (truck price only, medium).
  - `home_visit sets wantsVisit; online_meeting sets onlineMeeting`: assert both flags on the saved docs.
  - `rejects bad input`: a missing name, a phone of `"12345"`, a phone of `"+254712345678"` (Kenya), an email of `"x@"`, an empty `from`, or a homeSize of `"castle"` each return 400 with a non-empty `message`.
  - `honeypot: filled website field returns 201 with a fake ref and saves nothing`: count unchanged.
  - `a 4th open guest request from the same phone is refused with 429`: three succeed, the fourth returns 429 with message `"You already have 3 open requests. We'll call you soon, or message us on WhatsApp."`.
  - `catalog visitFee is 10000`: `GET /api/moves/catalog` → `data.extras.visitFee === 10000`. Check catalog's shape first and assert on wherever extras are returned.
  - `app booking still requires coordinates`: the existing `booking()` without `latitude` still returns 400 (regression).
- [ ] **Step 2: Run** `node --test --test-concurrency=1 tests/moving-quick.test.js`. Expected: FAIL (404 on the route).
- [ ] **Step 3: Implement.**
  - `readQuickInput(body)` validates per Global Constraints and builds stops as `{ name, address: "", latitude: null, longitude: null, placeType: "other", floor: 0, hasElevator: false, truckAccess: "at_door" }`.
  - `createQuick` checks open guest requests by `contactPhone` + `channel: "web_quick"` + `status ∈ ACTIVE` (limit 3, status 429). The estimate is the recommended truck's `priceMin`/`priceMax` with no extras or distance. It writes `statusHistory[0] = { status: "requested", at, note: "Website request, no account" }`, skips `notifyCustomer`, and calls `notifyStaff` with `"New website moving request"` and a message that adds ` (home visit requested)` or ` (online meeting requested on Calendly)`.
  - Route: `router.post("/quick", rateLimit({ windowMs: 60*60*1000, limit: 5, keyGenerator: ipKey, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many requests. Please try again later or message us on WhatsApp." } }), handle(...))`. It must be registered before `router.get("/:id")`. The handler's 201 check needs `req.path === "/quick"` too.
  - Change `"Choose a truck, or ask for a free home visit."` to `"Choose a truck, or ask for a home visit."`, update the `visitFee` comment and the swagger summary.
- [ ] **Step 4: Run** `node --test --test-concurrency=1 tests/moving-quick.test.js tests/moving.test.js`. Expected: all pass.
- [ ] **Step 5: Commit** `HomeMove: public quick request without an account; home visit 10,000 RWF`.

### Task 2: Backend email alert + guest-safe staff updates

**Files:**
- Create: `services/moveAlertService.js`
- Modify: `services/movingService.js` (`notifyCustomer` returns early when `!move.userId`; `createQuick` calls the alert)
- Test: `tests/moving-quick.test.js`

**Interfaces:**
- Consumes: `sendEmail(to, subject, text, html)` from `services/emailService`. Recipients follow the same rule as `signupAlertService.recipients()`, with the env var `MOVE_ALERT_EMAIL` and default `tiangroupinnovation@gmail.com`, and nothing in test.
- Produces: `notifyNewGuestMove(move) -> Promise<boolean>`. It never throws. Subject: `New HomeMove request {ref}: {from} → {to}`. Rows: Name, Phone, Email, From, To, Home size, Moving date, Check (None / Home visit, 10,000 RWF on site / Online meeting on Calendly), Notes, Source.

- [ ] **Step 1: Failing tests:**
  - `staff can move a guest request to quoted without errors and no Notification has userId null`: create a quick move, then as an admin call the existing admin update endpoint used in `tests/moving.test.js` to set status `quoted` with an amount. Expect 200 and `Notification.countDocuments({ userId: null }) === 0`.
  - `notifyNewGuestMove returns false in test env and does not throw`.
- [ ] **Step 2: Run them.** Expected: the first fails, because a Notification is created with a null userId or an error appears.
- [ ] **Step 3: Implement** the early return in `notifyCustomer` and `services/moveAlertService.js` (escape HTML as in signupAlertService). Call `void notifyNewGuestMove(move)` in `createQuick`.
- [ ] **Step 4: Run** `npm test`. Expected: whole suite passes.
- [ ] **Step 5: Commit** `HomeMove: email alert for website requests; skip customer notices for guests`. Push and open a backend PR.

### Task 3: Landing page `move/index.html`

**Files:**
- Create: `move/index.html`, `move/move.js`, `move/move.css`
- Modify: `config.js` (add `window.MOTA_API = "https://mota-be-v1-0-0-1.onrender.com/api";` and `window.MOTA_CALENDLY = "https://calendly.com/tiangroupinnovation/30min";`)
- Modify: `i18n.js` (RW strings for the page)
- Modify: `sitemap.xml` (add `/move/`)
- Test: `tests/move-page.test.cjs` (same simulated-DOM style as `tests/landing-interactions.test.cjs`)

**Interfaces:**
- Consumes: `POST {MOTA_API}/moves/quick` from Task 1.
- Produces, in `move/move.js` (attach to `window.MOTA_MOVE` for tests):
  - `buildPayload(form: HTMLFormElement) -> object`
  - `whatsappLink(payload) -> string`: `https://wa.me/250791364641?text=` + encoded lines "MOTA HomeMove request", Name, Phone, From, To, Home size, Date, Check, Notes.
  - `calendlyLink({ name, email, ref }) -> string`
  - `submit(form) -> Promise<void>`

Page content follows the spec sketch. It reuses `../styles.css`, `../redesign.css`, `../i18n.js`, `../config.js` and the site header/footer. Query `?size=small|pickup|medium|large` preselects the home size: pickup→few_items, small→one_bedroom, medium→two_bedroom, large→four_plus. `src` and `c` query params are passed as source and campaign (default source `website`).

- [ ] **Step 1: Failing tests:**
  - `calendlyLink` with ref `HM-ABC123`, name `Aline` and no email gives `https://calendly.com/tiangroupinnovation/30min?name=Aline&a1=HM-ABC123`, with no `email=`.
  - `whatsappLink` starts with `https://wa.me/250791364641?text=` and decodes to contain `From: Kicukiro`.
  - `?size=small` checks the `one_bedroom` radio.
  - `submit`: a mocked fetch resolving 201 `{data:{ref:"HM-ABC123",check:"online_meeting"}}` shows the text "Request HM-ABC123 received" and a link with `href` starting with the Calendly URL. For `check:"none"`, no Calendly link is shown.
  - `submit` double click: two calls to `submit` while the first is pending call fetch once.
  - `submit` network error: the message contains "send it on WhatsApp" and a wa.me link.
- [ ] **Step 2: Run** `node tests/move-page.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the page, JS and CSS. Add the RW strings to i18n.js for every visible string. Add `move/` to sitemap.
- [ ] **Step 4: Run** `node tests/move-page.test.cjs && node tests/landing-interactions.test.cjs`. Expected: PASS. Screenshot at 1440 and 390 width with headless Chrome and check the layout.
- [ ] **Step 5: Commit** `HomeMove quick request page (no account)`.

### Task 4: Landing page links + visit wording

**Files:**
- Modify: `index.html`, `i18n.js`, `marketing/video-kit/examples/homemove-cost.json`

This task is based on PR #11's branch, because PR #11 changed the same HomeMove block. Merge `origin/claude/simple-hero-20261130` into this branch first, or rebase once #11 merges.

- [ ] **Step 1:** Point the "Book a house move" button and the 4 truck cards to `move/?size=<key>&src=website&c=<same campaign as today>`, and remove the `data-webapp` attributes on them. Add under the actions: `Prefer a video call? <a href=CALENDLY target=_blank rel=noopener>Book 30 min online</a>` and `Have an account? <a data-webapp="/move/new">Book in the app</a>`.
- [ ] **Step 2:** Replace the visit wording:
  - Intro: "Not sure which truck you need? We visit your home (10,000 RWF, paid to our supervisor after the check-up) or meet you online."
  - Step 2: "Choose a truck, or ask for a home visit or an online meeting".
  - Schema description: "Home visit (10,000 RWF, paid on site) or online meeting, and a clear price before moving day."
  - Add the RW translations.
  - Video kit sticker: "Home visit or video call".
- [ ] **Step 3: Verify** `grep -n -i "free" index.html i18n.js marketing/video-kit/examples/homemove-cost.json | grep -i visit` prints nothing. `node tests/landing-interactions.test.cjs` passes.
- [ ] **Step 4: Commit** and push. Open the landing PR.

### Task 5: Admin guest tags and filter

**Files:**
- Modify: `src/pages/MovingPage.tsx`
- Backend support: in `adminList`, accept `channel` (`web_quick` filters) and add `"guest.name"` and `"guest.email"` to the search `$or` (backend PR from Task 1, with a test `admin list filters channel=web_quick`).

- [ ] **Step 1:** Add the backend test and filter, run `npm test`, and commit to the backend branch.
- [ ] **Step 2:** In the admin:
  - Extend the `Move` type with `channel?`, `guest?: { name?: string; email?: string }` and `onlineMeeting?: boolean`, and make `Stop.latitude`/`longitude` `number | null`.
  - The customer cell shows `m.userId ? fullName : m.guest?.name || 'Guest'`.
  - Add tags "Website, no account" (`channel === 'web_quick'`) and "Online meeting" (`onlineMeeting`).
  - `mapLink` returns null when lat/lng is null, and the detail view shows the typed address without a link.
  - Show the guest email as a `mailto:`.
  - Add a "Website requests" filter that sends `channel=web_quick`.
- [ ] **Step 3: Verify** `npm run build` (tsc + vite) passes. Run `npm run lint` if it exists.
- [ ] **Step 4: Commit** and push. Open the admin PR.

### Task 6: App visit wording

**Files:**
- Modify: `i18n/en.ts`, `i18n/rw.ts`, `i18n/sw.ts`, `i18n/fr.ts`, and the comment in `app/move/new.tsx`

- [ ] **Step 1:** Set `how_2` and `visit_title` in each language:
  - en: "Choose a truck, or ask for a home visit" / "Not sure? Book a home visit"
  - rw: "Hitamo imodoka, cyangwa udusabe kuza kureba iwawe" / "Ntubizi neza? Saba ko tuza kureba"
  - sw: "Chagua lori, au omba tuje kuangalia" / "Huna uhakika? Omba tuje kuangalia"
  - fr: "Choisissez un camion, ou demandez une visite" / "Pas sûr ? Demandez une visite"
- [ ] **Step 2:** Append the fee to `visit_body` in each language:
  - en: " The visit costs 10,000 RWF, paid to our supervisor after the check-up."
  - rw: " Gusura ni 10,000 RWF, wishyura umugenzuzi wacu nyuma yo kureba."
  - sw: " Ziara ni RWF 10,000, unalipa msimamizi wetu baada ya ukaguzi."
  - fr: " La visite coûte 10 000 RWF, à payer à notre superviseur après le contrôle."
- [ ] **Step 3: Verify** `grep -n -i "free\|ku buntu\|bure\|gratuit" i18n/*.ts | grep -i "visit\|kureba\|kuangalia"` prints nothing. Run `npx tsc --noEmit`.
- [ ] **Step 4: Commit** and push. Open the app PR (base master).

### Merge order

Backend (Tasks 1, 2, 5-backend) → admin → landing → app. The landing page must not go live before the backend endpoint exists on Render.
