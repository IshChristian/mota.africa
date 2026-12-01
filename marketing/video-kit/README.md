# MOTA video kit

Short vertical reels (1080×1920, 30 fps) for TikTok and Instagram, made from a small JSON file:
beat-synced cuts, music, whooshes on every transition, pops on the hook words, impacts, a riser into the
end card, kinetic text, 3D phone mockups, photo push-ins, counting prices and a confetti end card.

```sh
npm install
node render.mjs examples/homemove-cost.json out/homemove.mp4            # full size
node render.mjs examples/ride-demo.json out/ride.mp4 --preview          # half size, quick check
```

Lives in `marketing/video-kit/` of the website repo; images come from the site's `assets/` folder (or set `MOTA_ASSETS`). Not linked from the website. `CHROME_PATH` uses an
installed Chrome instead of downloading one; `CONCURRENCY=1` on small machines.

## Writing a reel

See `src/types.ts`. Scenes, in any order:

| type | what it does |
|---|---|
| `hook` | big words slam in one by one, `*word*` gets a red marker, optional emoji and background photo |
| `phone` | app screenshot in a phone flying up in 3D, tap ripple, badge |
| `photo` | full-screen photo with push-in, title wipe, spinning sticker |
| `list` | huge outlined number crashes in, tip slides under it |
| `price` | price range counting up, with a guide-price note |
| `cta` | logo bounce, pulsing button, confetti, link and phone |

`beats` sets length (cuts land on the beat). `transition`: `push` (flash cut), `slide-left`, `slide-up`,
`wipe`, `cube`, `flip`, `iris`, `clock`.

Keep it 12–18 s: hook (4 beats) → 2–3 middle scenes → CTA (5 beats).

## Logo

Set `"brand": "mota"` for rides and drivers, or `"brand": "homemove"` for MOTA HomeMove reels.
The end card shows the white logo on red; the corner shows the full-colour logo on a white badge, so it
stays visible over light app screens and dark scenes. Files: `brand/`. HomeMove reels link to
`mota.tiangroupinv.rw`; rides and drivers link to `motaapp.tiangroupinv.rw`. Without `brand`, a JSON file
whose name contains `homemove` is treated as HomeMove (and a `motaapp` link on its end card becomes
`mota.tiangroupinv.rw`).

## Music

`audio/make_audio.py` synthesises everything from scratch (numpy), so there is no copyright problem:
`beat-amapiano.wav` (112 BPM, log drum) and `beat-pop.wav` (120 BPM), plus `whoosh`, `pop`, `impact`,
`riser` and `click`. For extra reach, the owner can still pick a trending sound in TikTok/Instagram
before publishing (lower the video's own volume there).

Font: Manrope (SIL Open Font License, `public/fonts/OFL.txt`).
