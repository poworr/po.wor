# Notebook Part 1: Today Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Today becomes a free board with the day's list beside it, a sum up button, and one look shared by every page.

**Architecture:** A new `js/board.js` draws and saves the board in its own name, `planner:board:<day>`. The day's list stays the page
`js/planner.js` already draws, untouched. Sum up turns board pieces into ordinary list lines through the existing `askAI`. The ideas
board (`js/scan.js`) is deleted.

**Tech Stack:** plain classic scripts, no build, no libraries. Self-checks are `node js/<name>.test.js` with `assert`.

**Spec:** docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md (Part 1, "How it is saved", "Feel")

## Global Constraints

- Day text (`planner:2026-12-15`), notes and habits are never converted or rewritten by this part.
- Every write goes through `save(name, text)` in js/planner.js: it stamps the name, so the newest wins when syncing. A board saved
  without a stamp would be merged line by line by js/backup.js and broken.
- **No commits or pushes** until the user says "push it live" (this replaces the usual commit steps).
- Never touch the gym files or study/data. Fetch before starting.
- Position and opacity are the only animated properties; 250ms, `cubic-bezier(.22, 1, .36, 1)`; keys never animate; none of it under reduced motion.
- Every drag uses Pointer Events with `setPointerCapture`, and is cleaned up on `pointercancel`.
- Text boxes are 16px or more on phones. Controls are at least 44px on phones.
- Every page loads js/footer.js and keeps the shared header and footer.
- New syntax goes to the "Syntax study app" session as a list.

## Review Focus

- A sync or storage event arrives while a piece is being typed or dragged: the piece keeps its text and place.
- A broken or older `planner:board:` value: the board opens empty, and the bad value is not overwritten until the user writes something.
- Pieces placed far right on the Mac: reachable on a 375px phone by panning.
- Sum up pressed twice, or while the first answer is on its way: no line appears twice.
- The day changes (< >, midnight, another tab) while the AI is answering: lines land on the day they were asked for.

---

### Task 1: The board's data

**Files:** Create `js/board.js`, `js/board.test.js`

**Interfaces — Produces** (globals in the page, exports in Node):
- `readBoard(text) → Piece[]`, `writeBoard(pieces) → string` (`''` when there are none)
- `Piece = { id, x, y, text, shape, summed }`: `x`, `y` whole px ≥ 0; `shape` one of `'' circle dashed dotted square`; `summed` the text as it was when summed, or `''`
- `unsummed(pieces) → Piece[]`: those whose `text.trim()` is not empty and differs from `summed`

- [ ] **Step 1:** Write `js/board.test.js`:

```js
const assert = require('assert');
const { readBoard, writeBoard, unsummed } = require('./board.js');
const p = { id: 'a1', x: 40, y: 80, text: 'pay rent', shape: '', summed: '' };
assert.deepStrictEqual(readBoard(writeBoard([p])), [p]);
assert.strictEqual(writeBoard([]), '');
assert.strictEqual(writeBoard([{ ...p, text: '  ' }]), '');            // an empty piece is not kept
assert.deepStrictEqual(readBoard(''), []);
assert.deepStrictEqual(readBoard('not json'), []);
assert.deepStrictEqual(readBoard('{"pieces":[{"id":"a1","x":-5,"y":"7","text":"hi","shape":"star"}]}'),
  [{ id: 'a1', x: 0, y: 7, text: 'hi', shape: '', summed: '' }]);       // repaired, not dropped
assert.deepStrictEqual(unsummed([p, { ...p, id: 'b', summed: 'pay rent' }, { ...p, id: 'c', summed: 'old' }]).map((x) => x.id), ['a1', 'c']);
console.log('board: ok');
```

- [ ] **Step 2:** Run `node js/board.test.js`. Expected: FAIL, cannot find module.
- [ ] **Step 3:** Implement the three functions. Saved form: `{"v":1,"pieces":[...]}`.
- [ ] **Step 4:** Run again. Expected: `board: ok`.

### Task 2: From pieces to list lines

**Files:** Modify `js/board.js`, `js/board.test.js`

**Interfaces — Produces:**
- `SUM_SYSTEM` (string), `SUM_SCHEMA`: `{ items: [{ n, kind: 'task' | 'event' | 'note', text }] }`
- `sumLines(answer, pieces, dayText) → string[]`: `• ` task, `○ ` event, `– ` note
- `plainLines(pieces, dayText) → string[]`: every piece as a `– ` note, for devices with no AI

- [ ] **Step 1:** Add tests:

```js
const pieces = [{ ...p, text: 'pay rent!!' }, { ...p, id: 'b', text: 'call mum 6pm' }, { ...p, id: 'c', text: 'muddy bass' }];
const items = [{ n: 1, kind: 'task', text: 'pay rent' }, { n: 2, kind: 'event', text: 'call mum 6pm' }];
assert.deepStrictEqual(sumLines({ items }, pieces, ''), ['• pay rent', '○ call mum 6pm', '– muddy bass']);   // a piece the AI forgot is kept as a note
assert.deepStrictEqual(sumLines({ items }, pieces, '× pay rent\n  ○ call mum 6pm'), ['– muddy bass']);        // already on the list, done or not
assert.deepStrictEqual(sumLines({ items: [{ n: 9, kind: 'task', text: 'made up' }] }, pieces.slice(0, 1), ''), ['– pay rent!!']);
assert.deepStrictEqual(sumLines({}, pieces.slice(2), ''), ['– muddy bass']);
assert.deepStrictEqual(plainLines([{ ...p, text: 'two\nlines' }], ''), ['– two lines']);
```

- [ ] **Step 2:** Run. Expected: FAIL, `sumLines is not defined`.
- [ ] **Step 3:** Implement. Order follows `n`. Comparing with the day ignores bullet, indent and case. Use the prompt tried on gemma3:4b on
  15 Dec (12 of 14 sorted sensibly, nothing lost, 8 to 14s), and add two examples to it: a song idea is a note, "maybe Kyoto?" is a note.
- [ ] **Step 4:** Run. Expected: `board: ok`.

### Task 3: One look, and the row of pages

**Files:** Modify `notebook.html`, `css/style.css`, `js/planner.js` (views, 81–108 and 273–305), `js/theme.js`, `study.html`, `index.html`, `box.html`

**Interfaces — Produces:** CSS classes used by later tasks: `.tabs` (row of pages), `.btn`, `.btn.main`, `.small`; variables `--bg --text --muted --line --hover --ease`

- [ ] **Step 1:** Move the study page's tabs, buttons, font and spacing out of `.study…` rules into shared ones; delete the copies they replace.
- [ ] **Step 2:** Replace the dot menu with a visible row: today, week, month, notes, study. Study links to study.html until Part 5; goals joins in Part 3.
  Keep ⌥d ⌥w ⌥m ⌥n and ⌥← →, and add ⌥s.
- [ ] **Step 3:** Load js/theme.js on study, home and box, so the theme picked in settings colours all of them. Study loses its forced white.
- [ ] **Step 4:** Check every page in light, dark, blueprint blue and blueprint black at 1280 and 375. Expected: same font, same row, text contrast
  4.5:1 or more, no sideways scroll.

### Task 4: Write and move

**Files:** Modify `js/board.js`, `notebook.html` (`#day-view`), `css/style.css`, `js/planner.js` (`renderDay`, `syncFromFile`, the `storage` listener)

**Interfaces — Consumes:** Task 1. **Produces:** `window.drawBoard(date)`, called by `renderDay`; `window.boardBusy() → boolean`, true while typing or dragging

- [ ] **Step 1:** `#day-view` holds `.today` = `.board` + `.today-list` (the Today box and `#doc`, unchanged inside). A button hides the list, saved in this
  browser as `po.wor:board-only`.
- [ ] **Step 2:** Click an empty spot: a new piece opens there for typing. Click a piece: edit it. Leaving it empty removes it. Esc stops.
  Saves as you type, through `save('board:' + keyOf(date), writeBoard(pieces))`.
- [ ] **Step 3:** Press and move 4px or more: the piece follows the pointer by `transform`, then its `x`, `y` are saved. It can be caught again while settling.
  Arrow keys move the chosen piece 8px. Backspace on a chosen piece deletes it; ⌘Z brings back the last deleted or moved one.
- [ ] **Step 4:** `render()` from sync and storage events waits while `boardBusy()`, and runs after.
- [ ] **Step 5:** Check in the browser: write three pieces, move them, reload, go to yesterday and back. Expected: same text, same places, yesterday's list
  unchanged. Change `planner:board:…` from a second tab while typing. Expected: nothing typed is lost.

### Task 5: Circle

**Files:** Modify `js/board.js`, `js/ideas.js` (the bar, 310–375), `css/style.css`

- [ ] **Step 1:** Choosing a piece, or selecting its words, shows the existing bar. ◯ ◎ ◌ □ outlines the whole piece with `ideaMark(shape)`; the same shape again
  takes it off. ⌘1 ⌘2 ⌘3 ⌘5 do the same. The outline fades in; the piece does not move.
- [ ] **Step 2:** Check that circling in the list and in notes still works. Expected: as before.

### Task 6: Sum up

**Files:** Modify `js/board.js`, `notebook.html`, `css/style.css`

**Interfaces — Consumes:** Task 2; `askAI`, `aiHere`, `save`, `load`, `showNote`

- [ ] **Step 1:** The main button, "sum up", sends `unsummed(pieces)` and says "summing up…" until the answer. It is off while busy or with nothing new.
- [ ] **Step 2:** The day asked for is remembered. Lines are added to the end of that day's text, re-read at that moment, and pieces get `summed`.
- [ ] **Step 3:** New lines are marked until the next change, with one "undo" that removes exactly them and clears `summed`. A tap on a new line's bullet
  turns • → ○ → –.
- [ ] **Step 4:** With no AI: say so, and offer "add as notes", which uses `plainLines`.
- [ ] **Step 5:** Check with the 14 test pieces in Chrome and in the Mac app, going to another day while it works. Expected: the lines are on the right day, once.

### Task 7: Phone

**Files:** Modify `css/style.css`, `js/board.js`

- [ ] **Step 1:** At 700px or less, board and list are two pages side by side that snap, the board first, with two small labels to switch.
- [ ] **Step 2:** A tap on an empty spot writes there; a drag on empty space pans the board; a long press (300ms) then drag moves a piece. The piece being typed
  stays above the keyboard, using the same placing as the idea bar.
- [ ] **Step 3:** Check in Safari on the simulated iPhone: write, move, circle, pan to a piece at x 900, sum up, swipe to the list. Expected: no zooming in, nothing
  hidden by the keyboard, no accidental swipe while moving a piece.

### Task 8: Delete the ideas board

**Files:** Delete `js/scan.js`. Modify `notebook.html` (`#ideas-view`, `#notes-top`), `js/planner.js` (`OWN`, `ideas`, ⌥i), `js/note.js` (52, 202–203), `js/ai.js`
(`themeIdeas`, `THEME_*`), `js/ideas.js` (comments, theme stays readable in old lines), `css/style.css` (`.postit`, `.ideas-*`, `.resurface`, `.note-study-head`), `extension/` if it lists the file

- [ ] **Step 1:** Remove them. `#ideas` in an old address opens notes.
- [ ] **Step 2:** Run `grep -rn "scan.js\|ideasTop\|ideasTab\|showIdeas\|themeIdeas\|postit\|notes-top" js css *.html extension`. Expected: nothing.
- [ ] **Step 3:** Open a page with a saved idea. Expected: it looks and edits as before.

### Task 9: The last check

- [ ] **Step 1:** All self-checks: `for t in board today course habits same; do node js/$t.test.js; done`. Expected: all ok.
- [ ] **Step 2:** Chrome, the Mac app and the simulated iPhone, in light, dark and blueprint: nothing overlaps, is cut, or scrolls for nothing, with 0, 1 and 60 pieces
  and a 300-letter piece.
- [ ] **Step 3:** Export before and after: every old `planner:` name has the same text. A board made in Chrome opens in the Mac app through the iCloud file.
- [ ] **Step 4:** Dragging holds 60 frames a second with 60 pieces, measured in a visible window.
- [ ] **Step 5:** `wc -c` of js and css, not counting study/data, next to the size before. Report both, even if it grew.
- [ ] **Step 6:** The user tries it on this Mac. Nothing goes live without "push it live".
