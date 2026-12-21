# Woodstock Ink — standing brief

This file is the standing brief for future sessions on `wrappdex-team/WoodstockINK`.

## Stack

- TanStack Start, React, and Tailwind v4.
- Core UI files: `src/routes/index.tsx`, `src/components/book-dialog.tsx`, and `src/styles.css`.
- Define all colors as `@theme` tokens in `src/styles.css`. Never put hex color literals in JSX.
- Smoke-test with `scripts/browser-smoke.mjs` (phone `390x844` and desktop screenshots).

## Business facts (do not invent anything else)

- Studio name: **Woodstock Ink**
- Address: **354 Dundas St, Woodstock, Ontario**
- Artists:
  - **Luke Lessard** — `226-988-7405` (`tel:+12269887405`)
  - **Nate** — `226-581-7014` (`tel:+12265817014`)
- Facebook: `https://www.facebook.com/share/1E68nREBzZ/`
- Work on file:
  - Luke Lessard signed pieces: `public/work/luke-owl.jpg`, `public/work/luke-koi-coverup.jpg` (keep the koi as one before-and-after tile)
  - Uncredited studio pieces: `public/work/crowned-lion.jpg`, `public/work/nothing-is-forever.jpg`
- Hard exclusions: never mention or include Fuchs Holdings, a crown mark/logo, Chris as an artist, or `519-242-2524`.
- Do not invent hours, prices, or testimonials.
- No Supabase, email, or payments.

## Design direction (“black studio book”)

- Palette in `@theme` tokens: deep ink background, cream type, and antique gold for the studio name and one primary button per band. The skull mark in `public/favicon.svg` uses those same ink, cream, and antique-gold tones.
- Use `public/favicon.svg` as both favicon and header mark.
- Typography: `Cinzel` for the `WOODSTOCK INK` wordmark, `Outfit` for everything else.
- No 3D type, no bulbs, no scroll-blur sticky video, no letterboxing, no marquee.

### Header

Solid ink header with the skull mark, `WOODSTOCK INK`, and one gold `Book` button. After the header scrolls away, the same skull travels as a fixed top-left mascot at 20% opacity (`opacity-20`) and returns the visitor to the top when tapped. Hide the mascot while the booking dialog, gallery roll, or photo viewer is open.

### Hero

Full-bleed `public/hero.mp4` (`autoplay`, `muted`, `loop`, `playsInline`). Keep the face in frame with `object-cover` and a proper `object-position`. Type on a dark scrim: `"Custom tattoos. Walk-ins welcome."` with `Book now` (gold) and `Call` actions. The hero scrolls away naturally and does not stick or blur.

### Artists & Work

- Luke Lessard’s card with `226-988-7405`, a Gallery button, and his two signed pieces in a compact 2-column grid.
- Nate’s card with `226-581-7014` and a Gallery button, empty of photos until his photos exist.
- Studio work row for the lion and the “Nothing is forever” hand piece, also in a compact 2-column grid. Do not attribute those pieces to Luke or Nate, and do not show caption bars or accreditation lines under the photos.
- Each artist Gallery button opens a vertical photo-booth roll. Until extra gallery photos exist, the roll shows empty frames and the quiet label `No gallery photos yet`.
- Clicking any photo opens a clean photo viewer/lightbox.

### Visit & Request

- Address, then a row of icon-only Google Maps and Facebook buttons (`public/google-maps.svg`, `public/facebook.svg`) for `354 Dundas St, Woodstock, Ontario` and `https://www.facebook.com/share/1E68nREBzZ/`, plus both phone numbers.
- `src/components/book-dialog.tsx` saves the request locally (`localStorage`) and explicitly states that nothing was sent and the chair is not held. Offer direct call links to Luke and Nate.

### Mobile

One gold button per band, same cards, same type, crisp spacing on a 390px phone viewport.

## Verification

- Production build must finish with zero TypeScript or build errors.
- `node scripts/browser-smoke.mjs` against the running app must verify:
  1. Opening the Book dialog
  2. Both `tel:` call links
  3. The map link and Facebook link
  4. Opening a tattoo photo
  5. Saving a booking request locally and the “nothing was sent / chair is not held” copy
  6. Zero console/page errors and zero horizontal overflow on mobile (`390x844`)
