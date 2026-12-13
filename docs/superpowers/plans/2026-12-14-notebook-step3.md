# Notebook Step 3: Month View on a Phone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** On a phone (≤700px), the month is a small grid with up to 3 dots per day, and the picked day's lines show under the grid, where you can edit them. On a computer the month stays as it is.

**Architecture:**
- All in `js/planner.js` `renderMonth()`, plus a `#month-doc` holder in notebook.html and phone CSS.
- The day under the grid is a normal page (`makeDoc`), so typing, bullets, links and saving work as they do on the day view.

**Spec:** docs/superpowers/specs/2026-12-14-notebook-design.md (Step 3). Your answers:
- The day under the grid starts on today, or on the 1st if today isn't in that month.
- Tapping the picked day again opens the full day view.
- Swiping sideways on the grid changes the month.
- Each day shows up to 3 dots: solid when there are open tasks (• ○), faint when it only has done tasks or notes.

## Global Constraints
- Computers (>700px): the month draws exactly as it does today, and tapping a day opens that day.
- Don't change the user's own code beyond what this needs. Use the same editor as the day view.
- No new libraries. Push only on "push it live". New syntax goes to the study session.

## Review Focus
1. The editor under the grid saves like the day view does: newest wins when syncing, autosave runs, and dots update after typing.
2. A swipe never also counts as a tap (no day picked or opened by the swipe), and swiping on the lines below never changes the month.
3. Going to another month with < > or a swipe picks the 1st, or today in the current month. It never shows a day from another month.
4. 375px: tap targets are at least 44px tall, there's no sideways scroll, and the keyboard doesn't hide the line you're typing (the page scrolls to it).
5. Turning a phone or resizing across 700px redraws the right layout.

---

### Task 1: The phone month

**Files:**
- `js/planner.js`: renderMonth, a `monthPick` date, and the redraw of one box's dots when you type.
- `notebook.html`: `<div class="month-pick"><p class="month-pick-date" id="month-pick-date"></p><div class="doc" id="month-doc"></div></div>` after `#month`.
- `css/style.css`: the ≤700px month rules.

- [ ] **Step 1: Write the failing check `t.js`** (seeded today with `• open task`, yesterday with `× done`, at 375px):
  - today's box has `.month-dots` with 1 solid dot, and yesterday's has 1 faint dot;
  - `#month-doc` shows today's line;
  - tapping yesterday shows its line and puts the ring on it, and the view stays month;
  - tapping yesterday again: the view is day, and day is yesterday;
  - typing `• b` as a new line under today saves it, and the box gets 2 dots;
  - a pointer swipe of −80px on the grid moves to the next month, the pick is the 1st, and no day view opens;
  - the same swipe on `#month-doc` changes nothing;
  - no sideways scroll;
  - at 1024px there's no `#month-doc` on screen, and tapping a box opens the day.
- [ ] **Step 2: Run it.** Expected: FAIL (no `.month-dots`).
- [ ] **Step 3: Implement.**
  - Phone only (`narrow()`):
    - each box gets `.month-dots`;
    - `.picked` on the picked box;
    - `#month-pick-date` shows e.g. "mon 14 dec";
    - `makeDoc($('month-doc'), monthPick, '• start writing…')`.
  - Box tap: on a computer, or on the picked box → day view; otherwise pick it and redraw.
  - Swipe: pointerdown/up on `#month`. If dx is over 50 and |dx| is over 1.5×|dy|, call `step(±1)` and swallow the click that follows.
  - Page input while on the month: redraw that box's dots.
  - `resize` across 700px while on the month: `render()`.
- [ ] **Step 4: Run it.** Expected: PASS, with no console errors. Also check the day, week and notes views still draw.
- [ ] **Step 5: Commit** `feat(notebook): month on a phone: a grid with dots, the picked day's lines below to edit, swipe for the next month`

### Task 2: Finish
- [ ] Phone screenshots.
- [ ] Syntax to the study session.
- [ ] One fresh reviewer, then one fix pass.
- [ ] Wait for "push it live".
