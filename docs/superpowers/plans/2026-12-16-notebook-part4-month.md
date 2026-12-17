# Notebook Part 4: Month Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The left side of the month switches between the list it has now and a calendar you can add to, in any month.

**Architecture:** The month stays one CSS grid (js/month.js `drawMonth`). In calendar mode the calendar is one block over the left two columns and all the
day rows; the dates move into the spine's column, level with the habits. So the habits, sleep, streaks, keys and swipe on the right are the same code in both modes.
A click on a day opens a small box to read, add and open it. What a day shows comes from one plain function on its text, tested in node.

**Tech Stack:** plain classic scripts, no build, no libraries. Self-check: `node js/month.test.js` with `assert`.

**Spec:** docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md (Part 4)

## What it looks like

```
DECEMBER 2026                             list  |         code CS music +   sleep
mon     tue     wed     thu     fri    sat  sun |          💻  🧠  🎸       4 5 6 7 8 9 10  h
        1       2       3       4      5    6   | TUE  1   ×   ×   –           •            7
                • 2                             | WED  2   ×                     •          8
7       8       9       10      11     12   13  | THU  3       ×   ×           •            7
        • 1     18:00                           | FRI  4
                dentist                         | …
```

Click a day:

```
wednesday 9 december
○ 18:00 dentist
• buy strings
[ write something, like dentist 18:00 ]     open day
```

A phone: the calendar is the first page, swipe for the habits. A day there shows `○ 2` and `• 3`, because words don't fit; tap it to read them.

## Decisions this plan adds (to confirm)

- **The list comes first.** The month looks as it does now until the user switches. The choice is kept on each device, like the week's hours.
- **What you write in the box is an event (○)** unless it starts with another bullet (`. ` makes a task), the same rule as an empty hour in the week.
- **A day shows up to 3 events**, then "+2 more". A lone event may take 3 lines, so its words aren't cut. The box shows everything.
- **The week starts on Monday**, as on the week page.
- **No dragging days in the month.** The week does that.

## Global Constraints

- Drawing, switching and opening the box write nothing to a planner page. Adding goes through `save(date, text)` and reads the page again first.
- List mode looks and works exactly as today. Habits and sleep are the same in both modes.
- Every theme, no new colours or fonts. In blueprint on a computer, the calendar's lines lie on the paper's 20px grid.
- On a computer the whole month fits in the window, with no scrolling, down to the 16px rows it has now.
- Touch targets on a phone are 44px or taller. Keys never animate.
- The saved choice is `po.wor:month-calendar` (`'1'`, or not there). It isn't synced.
- **No commits or pushes** until the user says "push it live". Fetch before starting. Never touch the gym files or study/data.
- New syntax goes to the "Syntax study app" session as a list.

## Files

| File | What |
|---|---|
| js/month.js | `monthDay` on top, exported; the switch, the calendar, the day's box; `fit` and `snap` know about the calendar |
| js/month.test.js | new: what a day shows |
| js/planner.js | new `bulletLine(typed)`, taken out of js/week.js; `render` closes the box when you leave the month |
| js/week.js | `writeAt` uses `bulletLine` |
| notebook.html | `#month-day`, the day's box |
| css/style.css | `.cal…` beside the other month styles, with its blueprint and phone rules |

## Review Focus

- A sync or another tab redraws the month while you are typing in the box: your words stay, and the box still belongs to the same day.
- The page changed elsewhere after the box opened: adding keeps that change.
- Months of 4, 5 and 6 weeks (February 2027, December 2026, August 2026), and a window 600px tall: no scrolling, nothing over the habits.
- No habits at all: the calendar still has its full height and width.
- Idea lines, circled words and `<h2>` on a day: never raw code in a cell.

---

### Task 1: What a day shows

**Files:** js/month.js (top, before the `(() => {`), js/month.test.js

**Interfaces:**
- Consumes: `plainMarks(text)` (js/board.js), `findTime(line)` → `{ start, end, at, length } | null` and `timeText(minutes)` (js/week.js). Globals on the page, `require`d in node, as js/goals.js does with `withTime`.
- Produces: `monthDay(text)` → `{ events: [{ words, time, done }], tasks, left }`. `time` is `'18:00'` or `''`. `tasks` counts `•` and `×`; `left` only `•`.

- [ ] **Step 1: Write the failing test** in js/month.test.js:

```js
// What a day shows in the month's calendar (js/month.js). Run: node js/month.test.js
const assert = require('assert');
const { monthDay } = require('./month.js');

const d = monthDay('# a title\n○ lunch\n○ dinner 19:00-20:00\n⊗ 9:30 run\n• buy strings\n  • a sub-task\n× done\n• ~~let go~~\n› moved\n– a note');
assert.deepStrictEqual(d.events, [
  { words: 'lunch', time: '', done: false },            // no time: on top, like the week
  { words: 'run', time: '09:30', done: true },
  { words: 'dinner', time: '19:00', done: false }]);
assert.deepStrictEqual([d.tasks, d.left], [3, 2]);      // crossed out and moved aren't tasks to do
assert.deepStrictEqual(monthDay('○ d̶i̶n̶').events, []);    // cancelled
assert.deepStrictEqual(monthDay('○ ~~dinner~~').events, []);               // let go in the week
assert.deepStrictEqual(monthDay('○ see ◯⟦mum⟧ 18:00').events, [{ words: 'see mum', time: '18:00', done: false }]);
assert.deepStrictEqual(monthDay('○ **call** mum *').events.map((e) => e.words), ['call mum']);
assert.deepStrictEqual(monthDay('○ '), { events: [], tasks: 0, left: 0 });   // only just begun
assert.deepStrictEqual(monthDay(''), { events: [], tasks: 0, left: 0 });
console.log('month: ok');
```

- [ ] **Step 2:** `node js/month.test.js` → FAIL (`document is not defined`).
- [ ] **Step 3:** Write `monthDay`, the `module.exports` line, and put `if (typeof document !== 'undefined')` before the page part, as in js/week.js. Words lose the time, the priority stars and the `** * ~~ == \`` marks.
- [ ] **Step 4:** `node js/month.test.js` → `month: ok`. The month page in list mode is unchanged: compare screenshots from before and after at 1440 and 390 wide.

### Task 2: The switch and the calendar

**Files:** js/month.js, css/style.css

**Interfaces:**
- Consumes: `monthDay` (Task 1).
- Produces: `button.cal-day[data-day="9"]`, one per day, inside `.cal`; the class `with-cal` on `#month` in calendar mode; `openDay(n, byKey)` is called on a click (Task 3 writes it; until then it opens the day as a date does).

- [ ] **Step 1:** In the title cell, after "DECEMBER 2026", a button that names the other mode: `calendar` or `list`. It flips `po.wor:month-calendar`, calls `render()` and takes the focus back.
- [ ] **Step 2:** In calendar mode don't draw `.j-sum` and the day rows' `.j-gutter`. Draw `.j-date` in column 3, so it sits beside its habits. `.with-cal` sets `--gutter: 4.6em`; the phone has that width already.
- [ ] **Step 3:** Draw `.cal` at `grid-row: 2 / span <days>; grid-column: 1 / span 2`. Inside: `mon` to `sun`, then 7 equal columns, 4 to 6 equal rows, the first day under its weekday ((getDay() + 6) % 7 empty cells before it).
  A day: its number (today underlined and bold, weekends muted, like `.j-date`), `• 2` for the tasks left (`• ✓` when all are done, nothing when there are none), then its events: 3, or 2 and `+n more`.
  `aria-label`: "wednesday 9 december, 1 event, 2 tasks". `title`: every event in full.
- [ ] **Step 4:** Computer: `.cal { contain: size }`, so a full day can't stretch the habit rows. An event is one line with …; `.cal-event:only-of-type` wraps to 3 lines. Done events are muted.
- [ ] **Step 5:** Phone (700px or less): weeks at least 56px tall, the calendar at the top of its page. Events are hidden; `○ 2` shows their number.
- [ ] **Step 6:** `fit()` and `snap()` still count days by `.j-date`. In `snap`, calendar mode: the spine column is `3 * SQ`, `.cal`'s columns are `floor((date + writing) / 7)` rounded down to whole squares, its weekday row is one square, its weeks `floor` to whole squares.
- [ ] **Step 7:** Keys on `.cal-day`: ← → a day, ↑ ↓ a week, staying in the month, with `stopPropagation`. Enter or Space opens the box. With no cursor yet, ↓ or ↑ starts on today's `.cal-day`. The keys on the right side stay as they are.
- [ ] **Step 8: Check** in headless Chrome: list, then calendar, then reload keeps it. Every day 1 to 31 is under the right weekday in December 2026, February 2027 and August 2026. Each `.j-date` has the same top as its habit squares. Habits and sleep save the same in both modes. No scrolling at 1440×900, 1024×768 and 1200×600.

### Task 3: A day's box

**Files:** notebook.html, js/month.js, js/planner.js, js/week.js, css/style.css

**Interfaces:**
- Produces: `bulletLine(typed)` in js/planner.js → the line, or `''`: `'. milk'` → `'• milk'`, `'dentist 18:00'` → `'○ dentist 18:00'`, `'  '` → `''`. `window.closeMonthDay()`.

- [ ] **Step 1:** Take the bullet lines out of js/week.js `writeAt` into `bulletLine` and use it there. Check in the browser that an empty hour still makes `○`, and `. ` makes `•`.
- [ ] **Step 2:** In notebook.html, inside `#month-view` and outside the grid: `<div class="plan-box" id="month-day" role="dialog" hidden>` with the date as its name, a list, an input and the button "open day". `.plan-box` already sits at the bottom on a phone.
- [ ] **Step 3:** `openDay(n, byKey)` puts it under the day, or over it when there's no room. The list: events first by time, then the other lines, drawn with `show()` (js/planner.js), at most 40vh tall and then it scrolls. Nothing in the list is clickable.
  The input gets the cursor, except after a tap by a finger (the phone's keyboard would cover the list).
- [ ] **Step 4:** Enter: `bulletLine`, then `save(date, putIn(load(date), [line]))`, redraw, empty the input and keep the cursor in it for the next one. Not while `event.isComposing`.
  Leaving with words in the input adds them, like the week's box. Esc throws them away.
- [ ] **Step 5:** Esc or a press outside closes it; Esc gives the focus back to the day. "open day" opens it as a date does now. `render` closes it when the view isn't the month.
- [ ] **Step 6:** `drawMonth` while it is open on this month: the list is filled again and the input is left alone. Another month (`<` `>`): it closes.
- [ ] **Step 7: Check** in headless Chrome: add "dentist 18:00" to a day in March 2027 and find it on that day, in the week and in the calendar. Add two in a row. Type while another tab saves to the same day: both lines are there and the typed words stay. Esc adds nothing.

### Task 4: The whole check

- [ ] **Step 1:** All `js/*.test.js` pass, `node --check` on every js file.
- [ ] **Step 2:** Pictures in light, dark, blueprint blue and blueprint black at 1440, 768, 390 and 320 wide, in both modes. Blueprint: the calendar's lines are on the paper's lines.
- [ ] **Step 3:** Worst case: 12 events on one day, a 150-letter event without spaces, Thai and Japanese words, 12 habits, no habits, an empty month.
- [ ] **Step 4:** Safari's engine in a hidden window, then the simulated iPhone: swipe between the sides, tap a day, add a line with the keyboard open.
- [ ] **Step 5:** Update the comment at the top of js/month.js, and the Part 4 line in the design doc.
- [ ] **Step 6:** One fresh reviewer reads the whole change with the Review Focus above. Fix what matters, each with a failing check first.
- [ ] **Step 7:** Show the user. **Wait for "push it live".** After the push, send the study session the new syntax.

## Known limits

- Events from Apple Calendar show up to 60 days ahead (js/apple.js `AHEAD`). Further months show only what was written in the notebook.
- An event that lasts several days shows only on the day it was written.
