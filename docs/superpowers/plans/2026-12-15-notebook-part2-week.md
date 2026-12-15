# Notebook Part 2: Week Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The week becomes a place to plan: a tray of tasks, drag them onto days, hours when wanted, and what was left undone is there to plan again.

**Architecture:** The week moves out of `js/planner.js` into `js/week.js`. The tray is an ordinary page of lines, `planner:tray`, typed on with the
notebook's own editor. Leftovers are not stored anywhere: they are read from the past days each time, so nothing is rewritten until the
user plans one. Moving a task only moves lines between pages.

**Tech Stack:** plain classic scripts, no build, no libraries. Self-check: `node js/week.test.js` with `assert`.

**Spec:** docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md (Part 2)

## Decisions this plan adds (to confirm)

- **The week is Monday to Sunday, and < > goes a whole week.** Today it is a long row of days that slides one day at a time. A fixed week is
  easier to plan on and to drag onto, and removes code.
- **Leftovers are shown, not moved, until planned.** Moving them by itself at midnight would stamp old pages as new, and a phone with
  yesterday's copy could overwrite tasks finished on the Mac.
- **Phone: tap a task, then tap a day.** Dragging across seven stacked days with a finger is slow. The same row of days works with the keyboard on the Mac.
- A click on a task in the week opens that row of days. A click on the date or on empty space opens the day, as now.
- Today shows one quiet line when something was left: "2 left from before · plan".

## Global Constraints

- A day's text changes only when the user moves, ticks or types something. Opening the week writes nothing.
- Every write goes through `save(name, text)` in js/planner.js. Every move re-reads both pages first and finds the task by its text, not only its line number.
- `SINCE = '2026-12-15'`: undone tasks from earlier days (13 today) never appear as leftovers.
- A new bullet, `› ` (moved): shown faint, not a task, not done. It must be known in every place that lists bullets: js/planner.js (`show`, `parts`,
  the format menu), js/links.js `noteName`, js/month.js `KINDS`, js/popup.js `GROUPS`, js/board.js `newLines`, js/ideas.js, js/today.js `goalsFrom`.
- **No commits or pushes** until the user says "push it live". Fetch before starting. Never touch the gym files or study/data.
- Only position and opacity move; 250ms, `var(--ease)`; keys never animate; nothing under reduced motion.
- Drags use Pointer Events with capture, `translate` (not `transform`, which scale would stretch), and end on `pointercancel`, on a mouse with no button
  down, and never start on ctrl+click.
- New syntax goes to the "Syntax study app" session as a list.

## Review Focus

- A sync or another tab changes a page between picking a task up and dropping it: the task lands once, and nothing else is lost.
- The same words twice on one day, or on two days: only the one that was picked moves.
- A task with sub-tasks, some of them done: they stay together, and done ones stay on the old day.
- Midnight passes with the week open: yesterday's undone tasks become leftovers without a reload.
- A time that is not a time ("3:45 mix", "4.30 stars"): never changed, only placed, and easy to put back on top.

---

### Task 1: Lines that move

**Files:** Create `js/week.js`, `js/week.test.js`

**Interfaces — Produces** (globals in the page, exports in Node):
- `taskLines(lines, i) → string[]`: the line and the sub-lines indented under it
- `leftovers(days, today) → { page, i, lines }[]`: `days` is `{ '2026-12-15': text }`; undone tasks from `SINCE` to yesterday, newest day first
- `takeOut(text, i, line, past) → { text, lines } | null`: `past` true leaves `› ` in its place; null when that line is no longer there
- `putIn(text, lines) → string`: added at the end, after trailing blank lines are dropped

- [ ] **Step 1:** Write `js/week.test.js`:

```js
const assert = require('assert');
const { taskLines, leftovers, takeOut, putIn } = require('./week.js');
const day = '• song\n  • hook\n  × beat\n– idea\n• rent';
assert.deepStrictEqual(taskLines(day.split('\n'), 0), ['• song', '  • hook', '  × beat']);
assert.deepStrictEqual(taskLines(day.split('\n'), 4), ['• rent']);

assert.deepStrictEqual(takeOut(day, 4, '• rent', false), { text: '• song\n  • hook\n  × beat\n– idea', lines: ['• rent'] });
assert.deepStrictEqual(takeOut(day, 0, '• song', true), { text: '› song\n  › hook\n  × beat\n– idea\n• rent', lines: ['• song', '  • hook'] });   // done ones stay
assert.deepStrictEqual(takeOut('new\n' + day, 4, '• rent', false).lines, ['• rent']);   // a line came in above: found by its text
assert.strictEqual(takeOut('× rent', 0, '• rent', false), null);                          // ticked meanwhile
assert.deepStrictEqual(takeOut('• a\n• a', 1, '• a', false), { text: '• a', lines: ['• a'] });   // the one that was picked

assert.strictEqual(putIn('', ['• rent']), '• rent');
assert.strictEqual(putIn('• a\n\n', ['• rent', '  • b']), '• a\n• rent\n  • b');

const days = { '2026-12-14': '• too old', '2026-12-15': '• a\n× b\n› c\n• ~~d~~\n○ e', '2026-12-16': '• f', '2026-12-17': '• today', '2026-12-18': '• later' };
assert.deepStrictEqual(leftovers(days, '2026-12-17').map((l) => l.page + ' ' + l.lines[0]), ['2026-12-16 • f', '2026-12-15 • a']);
assert.deepStrictEqual(leftovers({ '2026-12-16': '× song\n  • hook' }, '2026-12-17').map((l) => l.lines), [['• hook']]);   // a sub-task left under a done one
console.log('week: ok');
```

- [ ] **Step 2:** Run `node js/week.test.js`. Expected: FAIL, cannot find module.
- [ ] **Step 3:** Implement. **Step 4:** Run again. Expected: `week: ok`.

### Task 2: Times

**Files:** Modify `js/week.js`, `js/week.test.js`

**Interfaces — Produces:** `timeOf(line) → minutes | null`; `withTime(line, minutes | null) → string` (24-hour, right after the bullet; null takes it out)

- [ ] **Step 1:** Add tests:

```js
for (const [line, t] of [['○ 18:00 call', 1080], ['○ call mum 6pm', 1080], ['• dentist 10:30', 630], ['○ 9.30am yoga', 570], ['○ 14:00-15:30 class', 840],
  ['• 12am', 0], ['○ 18時 会議', 1080], ['• buy 3 eggs', null], ['• pay 43500', null], ['• 25:00', null], ['• version 4.30', null]]) assert.strictEqual(timeOf(line), t, line);
assert.strictEqual(withTime('• gym', 1080), '• 18:00 gym');
assert.strictEqual(withTime('○ call mum 6pm', 570), '○ 09:30 call mum');
assert.strictEqual(withTime('• 18:00 gym ***', null), '• gym ***');
```

- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: `week: ok`.

### Task 3: The moved bullet everywhere

**Files:** Modify the seven places in Global Constraints, `css/style.css`, `js/habits.test.js`

- [ ] **Step 1:** Add to `js/habits.test.js`: a page with only `› code lesson` gives no `code` habit. Expected: passes already, and stays so.
- [ ] **Step 2:** `› ` is drawn faint. A click on it on the day puts it back to `• `. The month says "2 tasks · 1 moved".
- [ ] **Step 3:** `grep -n "•×○⊗" js/*.js`: every line is either changed or has a reason not to be.

### Task 4: The week and its tray

**Files:** Modify `js/week.js`, `js/planner.js` (remove `renderWeek` to `weekColumn`; `step`, `render`), `notebook.html`, `css/style.css`

**Interfaces — Consumes:** Tasks 1 and 3. **Produces:** `window.drawWeek()`, `window.weekBusy() → boolean`

- [ ] **Step 1:** Seven columns, Monday to Sunday, filling the window; a long day scrolls inside itself only when it must. < > and ← → go a week, t to this one.
- [ ] **Step 2:** Over them the tray: "this week", typed on like a list (`makeDoc` on `'tray'`), and beside it "left from before", at most 5 with "show all".
  Each leftover says its day.
- [ ] **Step 3:** In js/planner.js, the sync, storage and focus redraws ask one function, `busyHands()`: `boardBusy` or `weekBusy`.
- [ ] **Step 4:** Today's line "2 left from before · plan" opens the week. It is not there when nothing is left.
- [ ] **Step 5:** Check: opening and leaving the week changes no `planner:` text and no stamp. Expected: identical before and after.

### Task 5: Plan it

**Files:** Modify `js/week.js`, `css/style.css`

- [ ] **Step 1:** Mouse: press a task and move 4px. It follows the pointer, the day under it is marked, and it lands there. From a day back to the tray works too.
  Let go anywhere else, or press Esc: it glides back.
- [ ] **Step 2:** Click or tap a task, or Enter on it: a row of days opens, "tray mon tue wed thu fri sat sun", "next week" (its Monday) and "let go",
  which crosses the task out. On a phone it sits above the bottom edge, where the circle row sits.
- [ ] **Step 3:** One move function for both: re-read the two pages, `takeOut`, `putIn`, save both. If the task is gone: say so and change nothing.
  Then "moved to wednesday · undo". Undo works only while both pages are as the move left them.
- [ ] **Step 4:** Check every Review Focus case in the browser.

### Task 6: Hours

**Files:** Modify `js/week.js`, `css/style.css`

- [ ] **Step 1:** A switch, "hours", remembered on this device. Lines with a time sit at their hour; the others stay on top of the day. 8:00 to 22:00, longer when
  something is earlier or later. Two at the same time sit side by side. A thin line shows now.
- [ ] **Step 2:** Dropping on an hour writes the time, to the nearest half hour; dropping on top takes it out (`withTime`).
- [ ] **Step 3:** Phone: the hours of one day at a time, with the seven dates on top to switch.

### Task 7: The last check

- [ ] **Step 1:** `for t in week board today course habits same; do node js/$t.test.js; done`. Expected: all ok.
- [ ] **Step 2:** Chrome, the Mac app's engine and the simulated iPhone; light, dark and blueprint; 0, 1 and 40 tasks a day, and a 200-letter task.
  Nothing overlaps, is cut, or scrolls for nothing.
- [ ] **Step 3:** Export before and after: every page that was not touched has the same text and the same stamp.
- [ ] **Step 4:** A fresh reviewer reads the change with Review Focus in hand. Fix critical and important findings, each with a failing test first where one is possible.
- [ ] **Step 5:** The user tries it on this Mac. Nothing goes live without "push it live".
