# gym on po.wor: a playable demo

## Why
The gym app is one of the owner's projects. On po.wor it is a part of the portfolio:
visitors can try the real thing, not just read about it.

## Goals
- A `gym.html` page anyone can open and use: moving figures, PUSH/PULL/LEGS/FREE days,
  the exercise album, logging sets, History, beat-last-time and NEW BEST.
- A visitor's sets save only in their own browser.

## Not goals / must never happen
- No machine photos (they are the gym's and brands' images; po.wor is public).
- No real workout log, no cloud sync, no link to the private claude.ai app.
- No change to the gym repo or the real app.

## Approaches
1. **A po.wor page with the app inside (chosen).** `gym.html` has the usual header and footer, a
   one-line description, the app in an `<iframe>`, and an "open full screen" link.
   Keeps the po.wor rule (same header and footer) and leaves the app's one-screen layout alone.
2. The app fills the page with the po.wor header and footer added inside it. Rejected: the header eats
   space on an already full phone screen and changes the app's layout for po.wor only.

## Design
- `gym/` : a copy of the app's files (index.html and the .js files), never `photos/`.
  Two edits in the copy: drop the gym's location from the comment in catalog.js, and drop the help
  line about phone and Mac sync (it does not apply here). Without `photos/` the photo button hides itself.
- `gym.html` : header and footer as in box.html, `js/footer.js` loaded, a short line on what the app is
  and that sets save in this browser only, the iframe below, and an "open full screen" link to `gym/`.
  Phone: the frame fills the screen under the header. Desktop: the frame is centered, about a phone
  wide or a bit more, and tall.
- `index.html` : a new entry at the top, `WED-09-12-2026`, an icon plus a `gym` link, like `.life`.
- `js/footer.js` : a `gym` line in PROJECTS with the same icon.
- Icon (builder's call): a small line-drawn dumbbell SVG in the box icon's style.
- Study cards: `<iframe>` is already in study/data/html.json; add cards only for syntax that is new.

## Left to the builder
Exact frame sizes, the dumbbell drawing, the wording of the one line.

## Updating later
The demo is a snapshot of today's app; refreshing it means copying the files again.
