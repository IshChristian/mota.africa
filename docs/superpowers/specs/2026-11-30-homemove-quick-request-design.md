# MOTA HomeMove: quick request without an account

Date: 2026-11-30. Status: approved by the owner on 2026-11-30, with an optional email field added.

## Why

People who want to move house leave because the current path is too long. They have to create an
account, then fill in a long form with map points, floors, lifts, truck access and items. Most of
them only want a price. The owner wants a simple HomeMove page that **anyone** can open, fill in
quickly and send, **with no account**.

Success: more move requests reach the team, from people who would never have signed up.

## Goals

- A public page on the website where anyone can request a house move in under a minute.
- The request lands in the admin **Moves** list, the same as app requests, so the team calls back
  and follows it up in one place.
- The home visit costs **10,000 RWF, paid to our supervisor on site after the check-up**. It is no
  longer called "free" anywhere. The website and app don't take or track this payment.
- Someone who doesn't want a home visit can book a **30-minute online meeting** instead, to ask
  questions and show their home on a video call. Booking uses the owner's Calendly link:
  https://calendly.com/tiangroupinnovation/30min

## Non-goals

- No online payment. The visit fee is paid to the supervisor on site, and the move price is paid as
  today, outside the app.
- No in-app online-meeting booking in the mobile app for now. The app only gets the visit-fee wording.
- No account creation, password or SMS code on this page.
- The existing in-app booking flow stays as it is (except the visit-fee wording).

## Anti-goals (a failure even if it works)

- A form that is as long as the app's. If it needs a map, floors or an item list, it has failed.
- A page that spammers can flood with fake requests, burying real customers.
- Any text that still promises a free visit.

## Approaches considered

1. **Short form saved to the backend (chosen by the owner).** The page posts to a new public API.
   The request appears in admin Moves with a "Website, no account" tag and the team gets an alert.
   Trade-off: it needs backend and admin changes, but every lead is tracked in one place.
2. **Form that opens WhatsApp with the details typed in.** No backend work, live the same day.
   Trade-off: leads live only in WhatsApp, are hard to count and are easy to lose. Kept only as a
   secondary "Send on WhatsApp instead" link under the form.
3. **Let guests use the existing app form.** Rejected: the long form is the problem.

## What the customer sees

Page: `mota.tiangroupinv.rw/move/` (also reachable as mota.africa/move), English and Kinyarwanda,
the same look as the landing page.

```
  MOTA HomeMove
  Moving house? Get a price.
  No account needed. We call you back with the price.

  Your name            [                    ]
  Phone number         [ 07__ ___ ___        ]
  Email (optional)     [                    ]
  Moving from          [ e.g. Kicukiro, near Sonatubes ]
  Moving to            [                    ]
  Home size            ( A few items ) ( Studio / 1 bedroom ) ( 2–3 bedrooms )
                       ( 4+ bedrooms ) ( Office )
  Moving date          [ date, optional ]
  Not sure which truck?
  ( No, I'll let you suggest one )
  ( Visit my home: 10,000 RWF, paid to our supervisor after the check-up )
  ( Online meeting: 30 min video call to ask questions and show us your home )
  Anything else?       [ optional note       ]

  [ Send my request ]

  Prefer WhatsApp? Send it on WhatsApp (0791 364 641)
  To call us: 0733 700 075
```

After sending: "Request HM-123456 received. We'll call you on 07xx xxx xxx to confirm the
price." with the reference number, plus the WhatsApp and call links. There's no promised call-back time.

If they chose the online meeting, the confirmation shows a big **"Pick a time for your 30-min
meeting"** button that opens the Calendly link in a new tab. The link includes their name, email if
given, and the request ref (Calendly's `name`, `email` and `a1` URL parameters), so the team can match the meeting to the
request. The landing page's HomeMove section also gets a small "Prefer a video call? Book 30 min
online" link to the same Calendly page.

- Coming from a truck card (e.g. "Small truck") pre-selects the matching home size.
- The landing page's "Book a house move" buttons and truck cards point here instead of the web
  app. The web app link stays as "Have an account? Book in the app".
- The WhatsApp link opens wa.me/250791364641 with the form's details typed in.

## Backend (mota-be)

- New public endpoint `POST /api/moves/quick` with no login.
  - Accepts: name, phone, email (optional, checked for a valid format), from (text), to (text), homeSize, moveDate (optional), check
    (`none`, `home_visit` or `online_meeting`),
    truckKey (optional), notes (optional), source/campaign, and a hidden honeypot field.
  - Saves a MoveRequest with no user: `userId` becomes optional, and the new fields
    `guest: { name, email }` and `channel: "web_quick"` are added. For guests, stops keep the typed text
    in `name` and coordinates become optional (required only when there is no guest).
  - Returns the ref (HM-xxxxxx) and a price range from the truck size for the home size,
    shown only as a guide.
- Spam protection:
  - Rate limit of 5 requests per hour per IP (CF-Connecting-IP, same as other limits) and
    3 open guest requests per phone number.
  - A honeypot field.
  - Phone must be a valid Rwanda number (07x, 9 digits after the 0, or +2507x).
- Alerts: the existing staff in-app notification, plus an email to the owner's alert address
  (same as the sign-up alert) so a guest lead is seen quickly.
- `home_visit` sets the existing `wantsVisit`. The new field `onlineMeeting: true` records the online
  choice, and the staff alert says "online meeting requested (Calendly)".
- Visit fee: `EXTRAS.visitFee` becomes 10,000 RWF, with a note that it is paid to the supervisor on
  site after the check-up.
  The catalog returns it so the app and website show the number from one place.
- Guest requests can't be cancelled or accepted by the customer online. The team handles them by
  phone and updates the status in admin.

## Admin

- The Moves list and detail show an "Online meeting" tag when one was chosen.
- The Moves list and detail show a "Website, no account" tag, the guest's name, phone and email, and
  the typed addresses. There is no map link when there are no coordinates.
- A filter for "Website requests".

## Visit fee wording (everywhere)

Replace "free home visit" with "home visit: 10,000 RWF, paid to our supervisor after the check-up":
- Landing page: HomeMove intro, step 2, schema.org description, and the Kinyarwanda strings.
- App: `i18n/en.ts`, `rw.ts`, `sw.ts` and `fr.ts` (`how_2`, `visit_title`, and the visit option
  text), plus a comment in `app/move/new.tsx`.
- Backend: the visitFee value, comments, and the error message "ask for a free home visit".
- Marketing video kit: the `homemove-cost.json` sticker.

## Delivery

One PR each for website, backend, admin and app, all merged together. Backend first, because the
page needs the endpoint. Each PR has tests: backend unit tests for the endpoint (valid request,
spam limits, phone check, honeypot) and the existing landing interaction tests for the form.

## Calls Claude made (owner can change)

- The online meeting is shown with no price, because the owner didn't give one.
- No promised call-back time on the confirmation, because the owner didn't set one.
- Calendly is opened by a link. It isn't embedded in the page, so the page stays light.

## Left to the builder

- The exact page markup and styling, following the landing page's design.
- Whether `/move/` is a folder with index.html or `move.html`, depending on the host.
- Error messages for the form.
