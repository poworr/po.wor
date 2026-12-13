# notebook step 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** .life becomes notebook (notebook.html):
- the habit view is gone and saved habits are erased;
- the todo view is gone;
- japanese practice, programming and flashcards move to a new study.html.

**Architecture:**
- **No build step.** It's a static site with plain scripts sharing globals.
- **The note view stays and becomes "notes".** Step 2 grows it into the Notes section, so existing notes never disappear in between.
- **The study parts move from js/note.js to a new js/study.js**, loaded by study.html.

**Tech Stack:** HTML, CSS, plain JavaScript, localStorage. No test runner: each task's "test" is a check script run in the browser preview (`preview_start site`, then `javascript_tool`), which prints `PASS` or the failing line.

**Spec:** docs/superpowers/specs/2026-12-14-notebook-design.md (Step 1)

## Global Constraints
- **Look and voice:**
  - Menlo, black and white, the same header and footer on every page.
  - The footer comes from js/footer.js, and every page gets a PROJECTS line.
  - Comments in plain words.
- **Don't change the user's own code** beyond what each task names.
- **Git and links:**
  - No `?v=` cache busters.
  - Never commit `.claude/`.
  - Push only when the user says "push it live". Fetch first, and merge into main through the temporary folder.
- **Pages:**
  - Every page loads js/fresh.js right after js/footer.js.
  - The name is **notebook** (lowercase) and the address is **notebook.html**.
  - The footer keeps the • icon for notebook.
- **New syntax** goes to the study session (`local_c849cda9-273b-468c-99c9-a983d8f66556`), not into study/ directly.

## Review Focus
1. **Old copies bringing habits back.** A habit can come in again from another device, an old backup, the sync file or the gist. Expected: `merge()` ignores `habit`, and `habit` never shows up in localStorage again. Task 1's check covers this.
2. **Old bookmarks:**
   - `life.html#note/study/javascript`, `life.html#note/japanese`, `habit.html`, `japanese.html`, `write.html`, `planner.html`: each lands on the right new page.
   - Task 3 checks the study and japanese links.
   - Task 4 checks the rest.
3. **A japanese answer** written on study.html is still there after a reload and on the other device. Task 3 checks this.
4. **Flashcard progress (`cards`)** done on study.html still reaches autosave and the other devices. Task 3 checks this.
5. **A phone (375px wide)** can use study.html: the side list doesn't push the content off screen. Task 3 checks this.

---

### Task 1: Erase habits, remove the habit view

**Files:**
- Delete: `js/habit.js`
- Modify: `life.html`:
  - the `habit` row in the • menu;
  - `#habit-view`;
  - `#picker` dialog;
  - `#habit-legend`;
  - the `js/habit.js` script tag;
  - the habit words in export/sync titles and in the sync box text.
- Modify: `js/planner.js`:
  - `OWN`, `VIEWS`, the keys map (`KeyH`);
  - `render()` habit lines;
  - the ctrl legend text;
  - the `view === 'habit'` check;
  - the comments naming habit.
- Modify: `js/backup.js`:
  - `backupData()` drops `habit`;
  - `merge()` ignores `data.habit` and no longer reports "habits";
  - the header comments.
- Modify: `js/popup.js` and `popup.html`: remove the habit table and its click handler. Today's notes and quick-add stay.
- Modify: `extension/manifest.json` description: drop "tick your habits".
- Modify: `css/style.css`: remove the `.habit-*` and `.picker*` rules, except `.habit-help`, which notes still use for `#note-help`.

**Interfaces:**
- Produces: `backupData()` keeps the same shape minus `habit`. `merge(data)` keeps the same return string minus ", habits".

- [ ] **Step 1: Write the check** (run in the preview on life.html, after a reload):
```js
localStorage.setItem('habit', '{"habits":[{"id":"a","name":"run"}],"marks":{}}');
localStorage.setItem('po.wor:changed', JSON.stringify({ ...JSON.parse(localStorage.getItem('po.wor:changed') || '{}'), habit: 1 }));
location.reload();
// after reload:
const fail = [];
if (localStorage.getItem('habit') !== null) fail.push('habit still saved');
if ('habit' in JSON.parse(localStorage.getItem('po.wor:changed') || '{}')) fail.push('habit time still saved');
merge({ kind: 'po.wor', habit: { habits: [{ id: 'b' }] }, changed: { habit: Date.now() } });
if (localStorage.getItem('habit') !== null) fail.push('merge brought habits back');
if ('habit' in JSON.parse(backupData())) fail.push('backup has habit');
if (document.querySelector('[data-view="habit"]') || document.getElementById('habit-view')) fail.push('habit view still there');
fail.length ? fail : 'PASS';
```
- [ ] **Step 2: Run it.** Expected: fails with `habit still saved`, `merge brought habits back`, and the other lines.
- [ ] **Step 3: Implement the changes.** When js/backup.js loads, it runs one erase: `localStorage.removeItem('habit')`, and it deletes `habit` from `stamps()` (write the stamps back). `merge()` skips `data.habit` entirely.
- [ ] **Step 4: Run the check again.** Expected: `PASS`. No console errors on life.html or popup.html.
- [ ] **Step 5: Commit:** `feat(life): habits are gone: the view, the tracker and the saved habits (also from backups, sync and the popup)`

### Task 2: Remove the todo view

**Files:**
- Modify: `life.html`: the `todo` row in the • menu, `#todo-view`, and the "todo" words in the ctrl legend.
- Modify: `js/planner.js`:
  - `VIEWS` becomes `['day', 'week', 'month', 'note']`;
  - drop the `Slash` key;
  - drop `renderTodo()` and its `render()` branch, and the `days` hiding for todo;
  - in `step()`, drop the todo case;
  - remove the legend lines that start with `todo:` and the `⌥/  todo` word;
  - comments.
- Keep: the `@fri` move code, which day lines also use.
- **Once (user's choice):** on load, if `planner:todo` has lines, add them to the end of today's page (`save(today, …)`), then empty `planner:todo` and `stamp` both.

- [ ] **Step 1: Write the check:**
```js
const fail = [];
if (document.querySelector('[data-view="todo"]') || document.getElementById('todo-view')) fail.push('todo still there');
if ([...document.querySelectorAll('.view-list button')].map((b) => b.dataset.view).join() !== 'day,week,month,note') fail.push('menu order');
dispatchEvent(new KeyboardEvent('keydown', { code: 'Slash', altKey: true }));
if (location.hash.includes('todo')) fail.push('⌥/ still opens todo');
// before the reload: localStorage['planner:todo'] = '• buy rice'; after: today's page ends with '• buy rice' and planner:todo is empty
if (!load(new Date()).endsWith('• buy rice') || localStorage.getItem('planner:todo')) fail.push('todo lines not moved to today');
fail.length ? fail : 'PASS';
```
- [ ] **Step 2: Run it.** Expected: fails with `todo still there` and `menu order`.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it.** Expected: `PASS`. Day, week and month still draw, with no console errors.
- [ ] **Step 5: Commit:** `feat(life): the todo view is removed (tasks on days stay)`

### Task 3: The study page: japanese practice, programming, flashcards

**Files:**
- Create: `study.html`:
  - the same header and footer as the other pages;
  - scripts: footer.js, fresh.js, backup.js, japanese-data.js, japanese.js, study.js;
  - a side list with **japanese practice**, **programming** and **flashcards**;
  - a main area.
- Create: `js/study.js`. It holds the code moved from `js/note.js`:
  - the "Japanese practice" section;
  - the "Cards" section (`loadCards`, `allCards`, `dueCards`, `startReview`, `drawCard`, `reviewKeys`, `rate`);
  - the "Study" section (`STUDY`, `START`, `getData`, `openStudy`, `openLanguage`, `guideList`, `learnPage`, `headword`, `syntaxTable`).
- Modify: `js/note.js`: remove the moved sections, the `japanese` / `review` / `study` parts of `showPart`, the `p`, `r` and `s` keys, and the `#note/japanese` and `#note/study` hash handling. Also remove `drawModel` and the お手本 button under answer notes (`#note-model`): the example now lives on the study page.
- Modify: `life.html`: remove `#note-japanese`, `#note-study`, `#note-card`, `#note-study-list`, `#note-model`, `#japanese-view`, and the japanese scripts.
- Modify: `js/footer.js`: add `{ name: 'study', href: 'study.html', icon: <an open book in line SVG, same 24px stroke 1.6 style as gym/box> }` after notebook.
- Modify: `japanese.html` redirect → `study.html#japanese`.
- Modify: `css/style.css`: keep the existing `.note-study*`, `.note-card` and japanese rules (study.html uses the same classes). Add only the study.html layout (side list + main, stacked under 700px).

**Interfaces:**
- study.html addresses:
  - `#japanese`, `#programming`, `#programming/<lang>`, `#flashcards`;
  - an empty hash opens programming.
- `life.html` (later `notebook.html`) sends old study links on: on load, `#note/study[/x]` → `study.html#programming[/x]`, and `#note/japanese` → `study.html#japanese`.
- **答えを書く (write an answer, user's choice):** a text box opens right under the question on study.html, with お手本を見る beside it.
  - The answer saves to localStorage `japanese-answers` (`{ <question text>: answer }`).
  - Each save calls `stamp('japanese-answers')` and `autosave()`.
  - js/backup.js: `backupData()` adds `answers`, and `merge()` takes the newest, the same way as `cards`.
  - Old answer notes stay as ordinary notes.
- **Flashcards:** `rate()` keeps `stamp('cards')` + `autosave()`. study.html calls `loadAutosave(() => {})` so that autosave in Chrome and the Mac app works there too.

- [ ] **Step 1: Write the check** (on study.html):
```js
const fail = [];
location.hash = '#programming'; await new Promise((r) => setTimeout(r, 800));
if (!document.querySelector('.note-study-cards button')) fail.push('programming not drawn');
location.hash = '#flashcards'; await new Promise((r) => setTimeout(r, 300));
if (document.getElementById('note-card').hidden) fail.push('flashcards not shown');
location.hash = '#japanese'; await new Promise((r) => setTimeout(r, 300));
if (document.getElementById('japanese-view').hidden) fail.push('japanese not shown');
if (document.documentElement.scrollWidth > innerWidth + 1) fail.push('wider than the screen');   // run once at 375px
fail.length ? fail : 'PASS';
```
Also, on life.html:
- `#note/study/javascript` must end on `study.html#programming/javascript`.
- `#note/japanese` must end on `study.html#japanese`.
- There must be no `#note-study`, `#japanese-view` or `#note-model`.
- [ ] **Step 2: Run it.** Expected: fails, because study.html doesn't exist yet.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it at desktop width and at 375px.** Expected: `PASS` both times.
  - Then rate one flashcard and check that `JSON.parse(localStorage['po.wor:changed']).cards` got newer.
  - Then press 答えを書く, type an answer, reload, and check the answer is still under that question and in `backupData()`.
- [ ] **Step 5: Commit:** `feat(study): japanese practice, programming and flashcards get their own page`

### Task 4: Rename .life to notebook

**Files:**
- `git mv life.html notebook.html`.
- Create the new `life.html`: a redirect that keeps the hash. It runs `location.replace('notebook.html' + location.hash)`, plus a `<meta http-equiv="refresh">` fallback, like habit.html.
- Modify `habit.html`, `planner.html` and `write.html`: redirect to `notebook.html` (write: `notebook.html#note`).
- In `notebook.html`:
  - set `<title>notebook — po.wor</title>`;
  - the header label;
  - the • menu row `note` becomes **notes** (`data-view` stays `note`);
  - the sync box text: "planner and notes".
- In `js/footer.js`: `{ name: 'notebook', href: 'notebook.html', icon: '•' }`.
- In `index.html`: the two `.life` links and their text become notebook.
- In `app/powor.py`: the first page becomes `notebook.html`, and the comment changes to match.
- In `extension/manifest.json` and `extension/popup.html`: ".life" becomes "notebook".
- Every link that goes to `life.html#note/<id>`: the planner/note code and popup.js.
- Visible ".life" words in js comments that name the page file: change them to notebook.html. Leave other comments alone.

- [ ] **Step 1: Write the check:**
```js
// on life.html#note/abc → should end on notebook.html#note/abc
// on habit.html, planner.html, write.html → notebook.html
// on notebook.html:
const fail = [];
if (document.title !== 'notebook — po.wor') fail.push('title');
if (![...document.querySelectorAll('footer a')].some((a) => a.dataset.tip === 'notebook' && a.getAttribute('href') === 'notebook.html')) fail.push('footer');
if ([...document.querySelectorAll('.view-list button')].map((b) => b.textContent.split(' ')[0]).join() !== 'day,week,month,notes') fail.push('menu');
fail.length ? fail : 'PASS';
```
Also run `grep -rn "life.html" --include=*.html --include=*.js --include=*.py . | grep -v "^./life.html"`. Expected: no hits except comments that explain the redirect.
- [ ] **Step 2: Run it.** Expected: fails.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it.** Expected: `PASS`. Every redirect lands correctly, and there are no console errors on notebook.html, study.html, index.html or popup.html.
- [ ] **Step 5: Commit:** `feat: .life is now notebook (notebook.html); old addresses send you on`

### Task 5: Hand over
- [ ] **Step 1: Check on a phone width.** Take a screenshot of notebook.html and study.html at 375px, and show them to the user.
- [ ] **Step 2: Send the new syntax** to the study session (e.g. the redirect that keeps the hash).
- [ ] **Step 3: Wait for "push it live".** Then fetch, merge study/swift into main through the temporary folder, push, and wait until the live notebook.html has `notebook — po.wor`.
