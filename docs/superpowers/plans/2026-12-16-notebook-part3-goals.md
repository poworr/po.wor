# Notebook Part 3: Goals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A goals page where a few words become a path of small steps, and Today offers up to 3 of them to tap onto the list.

**Architecture:** The goals page is an ordinary page of lines, `planner:goals`, typed on with the notebook's own editor, like the week's tray. A goal is a
heading, its steps are the `•` lines under it. So typing, undo, phone keys, saving, sync and merging already work. `js/goals.js` replaces
`js/today.js`: its rules are plain functions on text, tested in node; its browser part draws the buttons and Today's suggestions.

**Tech Stack:** plain classic scripts, no build, no libraries. Self-check: `node js/goals.test.js` with `assert`.

**Spec:** docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md (Part 3)

## What it looks like

```
today   week   month   GOALS   notes   study

Learn to make music and write rhyme                     more steps
I want the style I like
× Play C, G, Am and F on a piano app (5m)
• Record the four chords (10m)
• Write four lines that rhyme (15m)

Master coding syntax                                    build the path

+ new goal                         8 steps added · undo · try again
```

On Today, over the list:

```
next steps · I have  1  [10]  30  60+  min                        hide
+ Record the four chords   10m
```

## Decisions this plan adds (to confirm)

- **A goal is a heading, its steps are normal task lines.** Edit, move (⌥↑ ⌥↓), tick and delete work as on a day. No new editor to learn.
- **Build the path only adds.** The steps go straight under the goal, with undo and try again beside it. It never replaces a step.
- **Ticking works both ways.** Done on any day ticks the path. Done on the goals page ticks today's list too, so it isn't left undone.
- **The old Goals note is copied, not deleted.** There are two notes named Goals: an empty, newer one hides the real one with two goals,
  so the Today box found no goals. The copy reads every note with that name. Deleting the two notes stays the user's choice.
- **The C, Python and CS course suggestions leave Today until Part 5**, when those subjects get paths. The course page and lessons stay on the study page.
  "Steer today" and Today's "ask AI" go too.

## Changed since this plan was written (idea boards, pointers, Apple sync)

- `js/board.js` no longer uses `aiHere` or anything from js/today.js. `aiHere` is used only by js/ideas.js.
- Make tasks is also a pointer (T, js/day-pointers.js → `window.tasksFrom` in js/ideas.js). It reads the goals the same way, so step 5 of Task 4 covers both.
- The pointers work on the day only. On the goals page selected text gets the small bar, as in notes.
- js/apple.js writes changed days straight to localStorage, not through `save`. A task ticked in Apple Reminders must tick the path too, so it also calls `window.sameTick`.
- Today's box keeps the id `today-box`: css/boards.css makes it narrower while a board is open.
- `node js/<name>.test.js` prints `<name>: ok` for some files. No `FAIL` and no error is a pass.

## Global Constraints

- Every write goes through `save(name, text)` in js/planner.js. Opening a page writes nothing, except the one copy of the old note.
- Nothing is added to a day unless the user taps it. Up to 3 steps a day. Steps are 1 to 25 minutes, the first 5 or less.
- Today and the goals page work with no AI. The build button shows only when `aiHere()` says yes.
- The path schema has no `minItems`, `maxItems` or `maxLength`: some cloud services refuse them. Limits are checked in code.
- `today:minutes` and `today:hide:<date>` keep their names, so the last choice stays.
- **No commits or pushes** until the user says "push it live". Fetch before starting. Never touch the gym files or study/data.
- Every theme, no new colours or fonts. Keys never animate. Touch targets on a phone are 44px tall.
- New syntax goes to the "Syntax study app" session as a list.

## Review Focus

- A step dragged to an hour in the week becomes `• 09:00-09:10 Record… (10m)`: ticking it still ticks the path. (Task 1)
- The goals page is edited while the AI is thinking: the steps land under the same goal, or nowhere if it is gone. (Tasks 1, 3)
- The phone opens the new version before it has synced: its copy of the old note must not beat a path built on the Mac. (Task 2)
- A task ticked in Apple Reminders ticks the path, and the next sync doesn't undo it. (Task 2)
- The next steps and an open idea board fit side by side on Today. (Task 4)
- A step already on another day or in the tray is not offered again. (Task 1)
- The AI sends nothing, a 40-minute step, or ", 5 minutes" inside the text. (Task 1)

---

### Task 1: The rules

**Files:**
- Create: `js/goals.js` (top part), `js/goals.test.js`

**Interfaces:**
- Consumes: `findTime`, `withTime` (js/week.js; global on the page, `require` in node, as js/habits.js does).
- Produces:
  - `goalsOf(text) → [{ i, line, words, detail, end, steps }]`, `end` = the line after its last non-blank line, `steps` = `[{ i, words, minutes, done }]`
  - `stepWords(line) → string`: no bullet, time, `(10m)` or end stars
  - `nextSteps(goals, minutes, { planned: Set, used, count }, start = 0) → [{ words, minutes }]`
  - `tickSame(text, before, after) → text`
  - `addSteps(text, i, line, steps) → { text, added } | null`, `dropSteps(text, added) → text`
  - `cleanSteps(answer, have) → [{ text, minutes }]`
  - `goalsFromNotes(texts) → text`
  - moved unchanged from js/today.js: `cleanPicks`, `PICKS_SCHEMA`, `KINDS`

Rules the tests pin:
- `#` to `######` starts a goal, and everything down to the next heading belongs to it. A plain line with no heading above is a goal by itself.
- Steps are `•` and `×` lines at the left edge. Crossed-out ones (`~~`) are left out. With no `(Nm)`, a step counts as 10 minutes.
- `nextSteps` takes the first open step of each goal, then the second ones, starting at goal `start`. A goal whose next step doesn't fit is skipped, not
  jumped ahead in. `used` and `count` are the minutes and number of steps already on today. If nothing fits and `count` is 0, it gives the shortest next step.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('assert');
const { goalsOf, stepWords, nextSteps, tickSame, addSteps, dropSteps, cleanSteps, goalsFromNotes, cleanPicks } = require('./goals.js');

const text = '# make music\nin my style\n• play C and G (5m)\n• record it (20m)\n\n# learn C\n× say hello (5m)\n• ~~skip~~ (5m)\n• use a loop';
const goals = goalsOf(text);
assert.deepStrictEqual(goals.map((g) => [g.words, g.detail, g.end]), [['make music', 'in my style', 4], ['learn C', '', 9]]);
assert.deepStrictEqual(goals[1].steps, [{ i: 6, words: 'say hello', minutes: 5, done: true }, { i: 8, words: 'use a loop', minutes: 10, done: false }]);
assert.deepStrictEqual(goalsOf('learn C\nmake music').map((g) => g.words), ['learn C', 'make music']);
assert.deepStrictEqual(goalsOf(''), []);

for (const l of ['• record it (20m)', '× 09:00-09:20 record it (20m)', '  • record it (20m) **', '• 18:00 record it']) assert.strictEqual(stepWords(l), 'record it', l);

const none = { planned: new Set(), used: 0, count: 0 };
const words = (list) => list.map((s) => s.words);
assert.deepStrictEqual(words(nextSteps(goals, 60, none)), ['play C and G', 'use a loop', 'record it']);
assert.deepStrictEqual(words(nextSteps(goals, 60, none, 1)), ['use a loop', 'play C and G', 'record it']);   // the day turns who is first
assert.deepStrictEqual(words(nextSteps(goals, 10, none)), ['play C and G']);
assert.deepStrictEqual(words(nextSteps(goals, 1, none)), ['play C and G']);   // nothing fits: the shortest
assert.deepStrictEqual(words(nextSteps(goals, 60, { planned: new Set(['play C and G']), used: 5, count: 1 })), ['record it', 'use a loop']);
assert.deepStrictEqual(nextSteps(goals, 10, { planned: new Set(['play C and G']), used: 5, count: 1 }), []);   // the time is used
assert.deepStrictEqual(nextSteps(goals, 60, { ...none, count: 3 }), []);
assert.deepStrictEqual(nextSteps([], 60, none), []);

// done on the list is done on the path, also from an hour of the week; and back again
assert.match(tickSame(text, '• 09:00 record it (20m)', '× 09:00 record it (20m)'), /× record it \(20m\)/);
assert.match(tickSame(text, '× say hello (5m)', '• say hello (5m)'), /• say hello \(5m\)/);
assert.strictEqual(tickSame(text, '× say hello (5m)', ''), text);       // deleted from the list: still done
assert.strictEqual(tickSame(text, '• buy milk', '× buy milk'), text);

const added = addSteps(text, 0, '# make music', [{ text: 'share it', minutes: 5 }]);
assert.strictEqual(added.text.split('\n')[4], '• share it (5m)');
assert.strictEqual(dropSteps(added.text, added.added), text);
assert.strictEqual(addSteps('new line\n' + text, 0, '# make music', [{ text: 'share it', minutes: 5 }]).text.split('\n')[5], '• share it (5m)');
assert.strictEqual(addSteps(text, 0, '# gone', [{ text: 'x', minutes: 5 }]), null);
assert.strictEqual(dropSteps(added.text.replace('share it', 'share it today'), added.added), added.text.replace('share it', 'share it today'));   // you edited it: it stays

assert.deepStrictEqual(cleanSteps({ steps: [{ text: ' • Open it, 5 minutes', minutes: 9 }, { text: 'Record it', minutes: 40 }, { text: '', minutes: 5 }, null] }, []),
  [{ text: 'Open it', minutes: 5 }, { text: 'Record it', minutes: 25 }]);
assert.deepStrictEqual(cleanSteps({ steps: [{ text: 'Record it', minutes: 12 }] }, ['record it']), []);   // already there, any case
assert.strictEqual(cleanSteps({ steps: Array.from({ length: 12 }, (_, n) => ({ text: 'step ' + n, minutes: 5 })) }, []).length, 8);
assert.deepStrictEqual(cleanSteps(null, []), []);

assert.strictEqual(goalsFromNotes(['# Goals\n\n', '# Goals\nlearn C\n• make music\n']), '# learn C\n\n# make music');
assert.strictEqual(goalsFromNotes(['# Goals\n']), '');
```
Also move the four `cleanPicks` asserts over from `js/today.test.js` unchanged.

- [ ] **Step 2: Run it.** `node js/goals.test.js` → FAIL, `Cannot find module './goals.js'`
- [ ] **Step 3: Write the functions** with the signatures above. `stepWords` takes the time out with `withTime(line, null)`. `addSteps` finds the goal by its line
  when its number changed, the nearest match, as `takeOut` does. `cleanSteps` caps the first step at 5 minutes only when `have` is empty.
- [ ] **Step 4: Run it.** `node js/goals.test.js` → no output

### Task 2: The goals page

**Files:**
- Modify: `notebook.html` (tab, view, script tags), `study.html` (tab), `js/planner.js` (`OWN`, `VIEWS`, `render`, `draw`, `save`, ⌥ keys, `LEGEND`), `js/goals.js`, `css/style.css`

**Interfaces:**
- Consumes: Task 1; `makeDoc`, `writeAtEnd`, `save`, `load`, `stamp`, `stamps`, `allNotes`.
- Produces: `goalsText() → text`, `window.drawGoals()`, `window.markGoals(doc)`, `window.sameTick(name, before, after)`.

- [ ] **Step 1:** A `goals` tab after month in notebook.html, and `<a href="notebook.html#goals">goals</a>` in study.html. A `#goals-view` section with
  `<div class="doc" id="goals-doc">`, a `+ new goal` button and one `sum-note` status line.
- [ ] **Step 2:** In planner.js add `'goals'` to `OWN` (so `#goals` opens on it and the day arrows hide) and to `VIEWS` after month. ⌥g opens it. Add it to the legend.
  `render` calls `window.drawGoals?.()`, and `draw` calls `window.markGoals?.(doc)` beside `markTray`.
- [ ] **Step 3:** `drawGoals` calls `makeDoc($('goals-doc'), 'goals', '# what do you want to reach?')`. `+ new goal` adds a blank line and `# ` at the end and types there.
  Goals.js draws once at its end when `view === 'goals'`, as note.js does.
- [ ] **Step 4:** `goalsText()`: when `planner:goals` has no text and no stamp, copy with `goalsFromNotes` from every note named Goals. Write it with
  `localStorage.setItem` and stamp it with **the newest of those notes' own times**, not now, so a real path from another device always wins.
- [ ] **Step 5:** In `save`, when the text changed, call `window.sameTick?.(nameOf(date), before, after)`. A day changed: `tickSame` on the goals. The goals changed:
  `tickSame` on today's page. It saves only when the text differs, which also ends the loop between the two.
  js/apple.js (where it writes `todo.pages`) calls `sameTick` for each day it changed.
- [ ] **Step 6:** Headings in `#goals-doc` are the page's own size in bold, with space above each goal. The six tabs fit at 320px on both pages.
- [ ] **Step 7: Check in the browser** (port 8123, localStorage backed up first). Expected: two seeded Goals notes give one page with both goals and both notes are
  unchanged; emptying the page and reloading does not bring them back; a newer `planner:goals` merged in wins over the copy; ticking on Today ticks the page and
  the other way; ⌥g, ⌥← ⌥→, back, and reload on `#goals` work; no console errors.

### Task 3: Build the path

**Files:**
- Modify: `js/goals.js`, `js/ai.js` (`aiHere` moves here from js/today.js), `css/style.css`

**Interfaces:**
- Consumes: `askAI(system, user, schema, progress)`, `addSteps`, `dropSteps`, `cleanSteps`.
- Produces: `window.aiHere() → Promise<boolean>`, used by js/ideas.js as now.

The prompt, tried on the user's two real goals with gemma3:4b (about 7 seconds each, short usable lines):

```js
const PATH_SYSTEM = 'Turn a goal into a path: 6 to 8 small steps, in the order to do them.\n' +
  'Write each step like a line on a to-do list: start with a verb, at most 12 words, one sentence, no explanation, no encouragement.\n' +
  'Each step is one concrete action with something to show at the end, 25 minutes or less. The first takes 5 minutes or less and needs nothing new.\n' +
  "Each step builds on the one before. Never write vague steps like 'learn the basics' or 'practice more'.\n" +
  'A goal with many parts: start with one part and stay with it.\n' +
  'Use their words and their level. Do not repeat the steps they already have.\n' +
  'Each step: its text (no time in it) and its minutes.';
```
It is sent `{ goal, detail, steps }`. `steps` holds the words already there, done or not.

- [ ] **Step 1:** `markGoals` puts one button on each goal's heading: `build the path`, or `more steps` when it has steps. Hidden until `aiHere()` says yes.
- [ ] **Step 2:** A click shows `thinking…` (or the model download), asks, then reads the page again and calls `addSteps`. Leaving the page, a sync or typing
  meanwhile loses nothing: typed lines stay, and the steps still land under their goal.
- [ ] **Step 3:** The status line says `8 steps added · undo · try again`. Undo calls `dropSteps`. Try again drops them and sends their words in `steps`, so the answer differs
  (the local AI gives the same answer to the same question). An error says why and changes nothing: `couldn't build the path: …`. With no AI, one line says
  `no AI on this device: write the steps yourself, one a line, starting with •`.
- [ ] **Step 4: Check.** With a stand-in `askAI`: build, undo, try again, an empty answer, an error, and a goal moved or deleted while it thinks. Then the real
  Ollama on both real goals without the length limits in the schema. Expected: every step 25 minutes or less and no line longer than two rows on a phone.

### Task 4: Today's next steps, and the old box goes

**Files:**
- Modify: `js/goals.js`, `notebook.html`, `css/style.css`, `js/ideas.js:457-480`, `js/habits.js`, `js/habits.test.js`, `js/month.js`, comments in `js/ai.js`, `js/course.js`, `js/planner.js`
- Delete: `js/today.js`, `js/today.test.js`

**Interfaces:**
- Produces: `window.drawToday()` (same name, so `renderDay` is unchanged); `autoDone(habitName, pageText, kindOfStep = () => 'other')`;
  `kindOf` now lives in js/habits.js; `stepKind(words) → kind` in js/goals.js, the kind of the goal that step belongs to.

- [ ] **Step 1: Add the failing habit test**

```js
const ofGoal = (words) => (words === 'play C and G' ? 'music' : 'other');
assert.strictEqual(autoDone('music', '× play C and G (5m)'), '');
assert.strictEqual(autoDone('music', '× play C and G (5m)', ofGoal), 'play C and G (5m)');   // a step of a music goal
assert.strictEqual(autoDone('music', '• play C and G (5m)', ofGoal), '');
```
- [ ] **Step 2:** Run `node js/habits.test.js` → FAIL on the second assert. Then add the parameter, pass `stepKind` at every `autoDone` call in js/month.js, and run it → no output.
- [ ] **Step 3:** `drawToday`: only on today. The time buttons 1 10 30 60+, up to 3 rows, hide and `show next steps`. Each row is one button: tap it and
  `• words (Nm)` goes at the end of today's list. `planned` = the words of every undone line on any day and in the tray; `used` and `count` come from the goals' steps on today's page, done or not.
- [ ] **Step 4:** The words for nothing to offer: no goals → `write a goal first` (opens goals); goals without steps → `build a path for your goals` (opens goals);
  time used → `that's your 10 min. pick more time for more`; every open step planned → `your next steps are already planned`; every step done → `every step is done. add more on goals`.
- [ ] **Step 5:** Make tasks reads `goalsOf(goalsText())` in place of the Goals note. Delete js/today.js, its test, its `.today-*` styles no longer used, and the js/course.js script tag in notebook.html (study.html keeps its own).
- [ ] **Step 6: Check.** `grep -rnE "today\.js|goalsFrom\(|findNote\('Goals'\)|suggestTasks|courseNext" js notebook.html study.html css` → nothing. In the browser: tapping adds exactly one line and
  takes the step off the offer; a step planned for Friday isn't offered; done in the week's hours ticks the path; Make tasks and Sum up still work; the month ticks a music habit.

### Task 5: The whole thing

- [ ] **Step 1:** `for f in js/*.js; do node --check $f; done` and `for t in goals week board course habits same apple; do node js/$t.test.js; done` → no output.
- [ ] **Step 2:** Every theme, 1440, 768, 390 and 320 wide, and keyboard only. A goal of 300 letters and a path of 40 steps. Expected: no sideways scroll, nothing overlaps.
- [ ] **Step 3:** The Mac app's engine in a private window, and a simulated iPhone: write a goal, tap a step onto today, tick it, see it on goals.
- [ ] **Step 4:** Two browsers through `merge`: a path built in one arrives in the other without AI.
- [ ] **Step 5:** One fresh reviewer reads the whole change with the Review Focus above. Fix what matters, each with a failing check first.
- [ ] **Step 6:** Put the plan's link and "Part 3 is built" in the design doc. Restore the test data. Show the user. **Wait for "push it live".**
  After the push, send the study session the new syntax.

## Known limits

- A step whose words are changed on the day's list no longer matches the path: tick it on goals.
- Editing goals on two devices while one is offline keeps only the newer page, as everywhere in the notebook.
- The small local AI writes plain, usable steps, but it can wander across a goal with many parts ("all coding languages"). A narrower goal gives a better path.
- A tick carried to the other page is stamped only just newer than that page was: when another device changed it meanwhile, its writing wins and the tick may be missing there.

## Changed while building

- Today's next steps are one line (a time menu, the steps that fit, ×), not a box: the old one took too much space.
- A line you're typing ticks its step once you leave it, not at every letter.
- `mergeLines(…, inPlace)`: on goals, lines from elsewhere come where they were put.
