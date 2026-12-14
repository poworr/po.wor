# Today station: build plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a fold-out box at the top of today's day view. You pick how much time you have (1, 10, 30 or 60+ minutes) and it suggests tasks from your Goals note, with an optional AI button. Ticked tasks go into today's page as `• task (Nm)` lines.

**Architecture:** one new classic script, `js/today.js`.
- Its pure function `suggest()` can be tested in Node through a `module.exports` guard.
- Its UI part runs only when `document` exists, and draws into a `#today-box` placed above `#doc`.
- `renderDay()` in planner.js calls `window.drawToday?.()`.

**Tech stack:** plain static site, classic scripts sharing globals, no build. The tests are plain `node` + `assert`.

**Spec:** docs/superpowers/specs/2026-12-15-today-station-design.md

## Global constraints
- Time buttons: `[1] [10] [30] [60+]`. 60+ counts as 60.
- Each pick is saved into the day as `• <text> (<N>m)`, added to the end of today's text with `save(day, …)`, then `render()`.
- The box shows only when the day on screen is today (`keyOf(day) === keyOf(new Date())`).
- Goals: the note named `Goals` (`findNote('Goals')`, js/links.js). **[goals]** opens it with `openLink('Goals')`, which creates it when it's missing.
- The steer line and hide last for today only: localStorage `today:steer:YYYY-MM-DD` and `today:hide:YYYY-MM-DD`.
- Solved lessons come from localStorage `study-solved` (an array of lesson ids). OSSU mastered comes from localStorage `study-saved-cards`, at `.ossu[].mastered`, laid over `study/data/ossu.json`.
- Lesson links go to `study.html#programming/<lang>`. OSSU links go to the course URL (the item's `syntax`).
- The AI uses `askAI(system, user, schema)` (js/ai.js). The button is hidden when it throws "no AI".
- Push only when the user says "push it live". Never commit `.claude/`. New syntax goes to the study session (`local_c849cda9-…`), not into study/.
- Every theme stays readable: use the existing CSS variables `--text`, `--muted` and `--line`, with no new colors.

## Review focus
1. No Goals note yet: the box says "write your goals first" with a [goals] button, not an empty list or an error.
2. Every lesson in a language solved, or every OSSU course mastered: that goal falls back to "practice <goal> for N min", with no crash.
3. Adding the same pick twice on one day: skip a line that's already on the page, so nothing is duplicated.
4. The AI returns junk or times out: show "AI couldn't answer: <reason>" and keep the built-in list.
5. The phone width (375px): the box doesn't overflow and the buttons wrap.

---

### Task 1: suggest() and its self-check

**Files:** create `js/today.js` (the logic part) and `js/today.test.js`.

**Interfaces:**
- Produces `suggest(goals: string[], minutes: number, data: {lessons, ossu, solved: string[], mastered: string[]}) → [{text, minutes, kind, link}]`.
  - `kind` is one of `code`, `cs`, `music`, `journal`, `reading` or `other`.
- Produces `goalsFrom(noteText: string) → string[]`: the note's lines without its name line or blank lines, with bullets `•–-*` stripped.
- Export: `if (typeof module !== 'undefined') module.exports = { suggest, goalsFrom };`

- [ ] **Step 1: write `js/today.test.js` with these asserts:**
  - `goalsFrom('# Goals\n• learn C\n\n- read a book')` deep-equals `['learn C', 'read a book']`.
  - With goals `['learn C','make music','read a book','journal','OSSU intro']`, 10 minutes, a C lesson id `c-1` unsolved and `ossu-1` unmastered:
    - the kinds include `code`, `music`, `reading`, `journal` and `cs`;
    - the C pick's text contains the lesson's title and its link is `study.html#programming/c`;
    - the reading pick reads `read 10 pages`.
  - Every pick's `minutes` is ≤ the time chosen, and the total ≤ the time chosen + 5. A minimum of 1 pick, and a maximum of 5.
  - At 1 minute, at least 1 pick, each with `minutes === 1` (for example `read 1 page`, `one line about today`).
  - With every C lesson solved, the C pick is `practice C for N min` (review focus 2).
  - An unknown goal `garden` gives `work on garden for N min`, with kind `other`.
  - `suggest([], 10, data)` returns `[]`.
- [ ] **Step 2:** run `node js/today.test.js`. Expected: it fails, because `suggest` is not defined.
- [ ] **Step 3: write `goalsFrom` and `suggest` in `js/today.js`.**
  - Keywords: `\bc\b|python|code|program` → code (the language: `python` if mentioned, else `c`); `ossu|\bcs\b|computer science` → cs; `music|beat|song` → music; `journal|diary` → journal; `read|book` → reading.
  - Each pick is `min(minutes, size)`, where size is 5 for a lesson, the time chosen for reading (1 page per minute), 1 or 10 for a journal, and 1, 10 or 30 for music.
  - Go round the goals in order, one pick each, until the time is used up or there are 5 picks.
  - The wording is fixed in the spec's table.
- [ ] **Step 4:** run `node js/today.test.js`. Expected: no output, exit code 0.

### Task 2: the box on today

**Files:** edit `js/today.js` (the UI part, wrapped in `if (typeof document !== 'undefined') { … }`), `notebook.html` (the `<div id="today-box" hidden></div>` before `#doc`, and `<script src="js/today.js">` after js/cloud-ai.js), `js/planner.js` (`renderDay` calls `window.drawToday?.()`), and `css/style.css` (a `.today-box` block next to the day-view styles).

**Interfaces:**
- Consumes `suggest`, `goalsFrom`, and the planner globals `day`, `keyOf`, `load`, `save`, `render`, `findNote`, `openLink`.
- Produces `window.drawToday()`.

- [ ] **Step 1:** `drawToday()` hides the box when the day isn't today, or when `today:hide:<key>` is set. Otherwise it draws:
  - a title line with the 4 time buttons (the last one picked is saved in `today:minutes`, default 10);
  - the steer input;
  - one checkbox row per pick: text, `Nm`, kind, and a link when there is one;
  - the buttons `add N to today`, `ask AI` (Task 3), `goals` and `hide`.
  - It loads lessons from `study/data/lessons.json` and OSSU from `study/data/ossu.json` with `fetch`, once per page, kept in memory.
- [ ] **Step 2:** no Goals note means the message `write your goals first, one a line` plus the [goals] button (review focus 1).
- [ ] **Step 3:** "add" adds the ticked picks that aren't already a line on today (review focus 3), then calls `save(day, text)` and `render()`. A checkbox has an accessible name: its text.
- [ ] **Step 4:** check in the preview (tab `seed`; back up the localStorage keys first and restore them after):
  - today shows the box, and yesterday doesn't;
  - the 1, 10 and 30 buttons change the picks;
  - tick 2 and add them: the day text gains 2 `• … (Nm)` lines;
  - adding again creates no duplicates;
  - hide hides the box until tomorrow;
  - no Goals note gives the message;
  - at 375px, nothing overflows;
  - no console errors.

### Task 3: ask AI

**Files:** edit `js/today.js`.

**Interfaces:**
- Consumes `askAI(system, user, schema)`.
- Schema: `{type:'object', properties:{picks:{type:'array', items:{type:'object', properties:{text:{type:'string'}, minutes:{type:'integer'}, kind:{type:'string', enum:['code','cs','music','journal','reading','other']}}, required:['text','minutes','kind']}}}, required:['picks']}`.

- [ ] **Step 1:** the `ask AI` click sends the goals, the steer line, the minutes, the built-in picks (as JSON) and the next lesson and course titles.
  - The system prompt: suggest 3 to 5 small tasks that fit the minutes, for building daily habits, following the steer line; use the lesson and course titles given.
  - It replaces the list with the AI's picks, with each one's minutes capped at the time chosen and links kept from matching built-in picks.
  - The button reads `asking…` while it works.
- [ ] **Step 2:** on an error, show `AI couldn't answer: <message>` under the buttons and keep the list (review focus 4).
- [ ] **Step 3:** check in the preview: with no AI there, it shows the error line and the list stays. Clean up afterwards.

### Task 4: hand over
- [ ] Send the study session the new syntax (for example the `module.exports` guard for Node plus the browser, and `fetch` with an in-memory cache).
- [ ] The next "push it live" adds: `js/today.js`, `js/today.test.js`, `notebook.html`, `js/planner.js`, `css/style.css`, `study/data/ossu.json`, `study/data/langs.json`, both docs files, and the study cards.
