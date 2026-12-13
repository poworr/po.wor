# Notebook Step 2: Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Notes become linked pages: `[[links]]` and `#tags` everywhere, a Notes home with a dot graph, search and a list, "linked from" and "add #tag?" under each page, and rename/delete.

**Architecture:**
- Pages stay where notes are today: `planner:note:<id>`, named by their first line. Sync, backup and autosave need no change.
- `js/links.js` is a new classic script, loaded after planner.js and before note.js. It finds pages by name, makes new ones, reads links and tags out of text, and opens a link from any view.
- `js/graph.js` is a new IIFE: our own canvas force graph, with no library.
- `js/note.js` swaps its side list for the home page and adds the parts under each page.

**Tech Stack:** plain JS, canvas 2D, localStorage. No build step and no test runner, so checks are browser scripts run in the preview (http://localhost:8123).

**Spec:** docs/superpowers/specs/2026-12-14-notebook-design.md (Step 2). Decisions since then, from the user's answers:
- `[[name]]` finds the note whose name matches, ignoring case. If none matches, it makes a new note whose first line is `# name`.
- Opening notes shows the home page: graph, then search, then pages and tags. The side list goes away, and a `‹ notes` link on each page goes back home.
- Typing `[[` pops up matching page names. ↑ ↓ and enter pick one, and the `]]` is closed for you.
- "add #tag?" puts the tag on a tags line at the bottom of the page. If the last line isn't a tags line yet, one is made.

## Global Constraints
- Every page loads js/footer.js and js/fresh.js. study.html is unchanged.
- No outside libraries. The look is black and white Menlo, like the rest of notebook.
- Don't change what the user built: the note blocks (cornell, cards, mind map, code …), the slash words, the / menu and the day editor all keep working.
- A tag is `#` followed by letters, numbers, `_` or `-` (any language), at the start of a line or after a space. Regex: `/(^|\s)#([\p{L}\p{N}_-]+)/gu`. `# heading` (with a space) is not a tag.
- A link is `[[name]]`. Regex: `/\[\[([^\[\]\n]+?)\]\]/g`. The name is trimmed and matched ignoring case.
- New syntax goes to the study session at the end. Push only when the user says "push it live".

## Review Focus
1. Clicking a `[[link]]` or `#tag` on a day line, a week column or a month box opens the link. It must not start typing, open that day, or mark a bullet done.
2. Renaming a page rewrites `[[old]]` to `[[new]]` in every page and day, and nothing else. A page called "a" must not change "[[ab]]".
3. Two pages with the same name: links go to the most recently changed one, and nothing crashes.
4. A page with 0 links, or 200 pages: the graph settles, stays on screen, and doesn't slow typing. It only runs while the home page is visible.
5. Phone (375px): the graph, the search and the list stack with no sideways scroll. Pinch zooms the graph, and dragging a dot doesn't scroll the page.

---

### Task 1: [[links]] and #tags everywhere

**Files:**
- Create: `js/links.js`
- Modify:
  - `js/planner.js`: `element()` draws links and tags; `suggest()` gets a `[[` branch.
  - `notebook.html`: load links.js after planner.js.
  - `css/style.css`: `.wikilink`, `.tag`.

**Interfaces (produces):**
- `findNote(name) -> id | ''`: newest stamped note whose `nameOf` matches, ignoring case.
- `noteName(id) -> string`: note.js's `nameOf`, moved here so both can use it. note.js uses this one.
- `allNotes() -> [{id, name, text}]`
- `linksIn(text) -> string[]`: the names, trimmed.
- `tagsIn(text) -> string[]`: lower case, without `#`, no repeats.
- `openLink(name)`:
  - makes the note if it's missing (`save('note:'+id, '# '+name)`, with id = `Date.now().toString(36)`);
  - then sets `location.hash = '#note/'+id` and `goTo('note')`.
- `openTag(tag)`: the home page with the search set to `#tag`. The hook is given in Task 2; until then it just opens the home page.

- [ ] **Step 1: Write the failing check `t1.js`** (in the workspace):
  - seed `planner:note:a1 = "# Trip\n[[Packing]] #travel"` and today = `"• buy [[trip]] tickets"`;
  - draw the day: one `.wikilink` with text `trip`, and the bullet still clickable;
  - click the link: the view is note, the hash is `#note/a1`, and the day line wasn't edited;
  - `linksIn('[[a]] x [[ b ]]')` is `['a','b']`;
  - `tagsIn('# head\n#Travel x #日本')` is `['travel','日本']`;
  - `findNote('TRIP') === 'a1'`;
  - `openLink('new page')` makes a note whose text is `# new page`;
  - week view: clicking a `.wikilink` doesn't open the day;
  - in the editor, typing `[[tr` shows the suggest list with `Trip`; Enter gives `[[Trip]]`.
- [ ] **Step 2: Run it.** Expected: FAIL (`linksIn is not defined`).
- [ ] **Step 3: Implement.**
  - `element()` gets two more split parts. `[[…]]` becomes `<a class="wikilink" data-link="name">`, and a tag becomes `<a class="tag" data-tag="x">#x</a>`.
  - One `document` click listener in **capture** phase in links.js catches `.wikilink` and `.tag`. It calls stopPropagation and preventDefault, then opens the link or tag. It does nothing while reading mode is off and you're typing on that line (the text box is not an `<a>`, so this can't happen anyway).
  - `suggest()`: if the text before the caret ends with `[[` plus letters, the picks are matching note names (up to 8). The new kind `'link'` inserts `name]]`.
- [ ] **Step 4: Run `t1.js`.** Expected: PASS, with no console errors. Run t3.js on study.html too: still PASS.
- [ ] **Step 5: Commit** `feat(notebook): [[links]] and #tags work on every line; typing [[ suggests page names`

### Task 2: The Notes home, and the parts under each page

**Files:**
- Modify:
  - `js/note.js`:
    - the home page replaces the side list (drawList, stepNote, setSide, toggleSide, the ⌘b/⌥s/j/k keys, NOTE_KEYS text);
    - add `showHome()`, `drawUnder()`, `renameLinks(oldName, newName)`, `deletePage()`.
  - `notebook.html`:
    - remove `#note-side-toggle`, `.note-side`, `#note-list` and `#note-new`;
    - add `#note-home` (canvas holder `#note-graph`, `input#note-search`, `#note-tags`, `ul#note-pages`, a "+ new page" button) and `#note-top` (`‹ notes`, `⋯` → delete page);
    - add `#note-under` (linked from, add #tag?).
  - `css/style.css`: styles for the home, the list, the tag chips and the under-page parts. The phone stacks them.

**Interfaces:**
- Consumes everything from Task 1.
- Produces `window.drawGraph(canvasHolder, pages)` (called if it exists; Task 3 adds it).
- `pages = [{id, name, links:[ids], tags:[...]}]`.

**Behaviour:**
- `#note` shows the home page, and `#note/<id>` shows that page. Opening notes from the • menu shows home.
- **Home:**
  - The search filters by name and text. `#x` in the search filters by tag.
  - Tag chips show a count; tapping one fills the search.
  - Pages are listed newest first, and tapping one opens it.
  - "+ new page" (key `n`) makes `# ` and starts writing.
- **Under a page:**
  - "linked from": every note and every day whose text has `[[this name]]`. Days come with their date and open that day.
  - "add #x?": for each tag used anywhere that's missing from this page, when the page's text has the word x (whole word, ignoring case). One tap adds it.
- **Tags line:** the last line, if it holds only tags. Otherwise a new last line is added.
- **Rename:** when you leave a page (open another, go home or blur), if its name changed from the name it had when it opened, `renameLinks` rewrites `[[old]]` (ignoring case, whole name only) in every `planner:note:*` and `planner:YYYY-MM-DD` key. It uses `save()`, so each change is stamped and synced.
- **Delete:** ⋯ → "delete page" → `confirm('delete "name"? this can\'t be undone')` → `save('note:'+id, '')` (the same as emptying it today) → home.

- [ ] **Step 1: Write the failing check `t2.js`:**
  - `#note` shows `#note-home` and not `#note-doc`;
  - the search `pack` lists only Packing;
  - the search `#travel` lists only Trip;
  - the Packing page shows "linked from: Trip" and today's date;
  - a page with the text "japanese grammar" shows "add #japanese?" when another page has `#japanese`; the tap adds `#japanese` as the last line;
  - renaming Trip's first line to `# Journey` and going home turns today's line into `[[Journey]]`, while `[[Trippy]]` in another page stays the same;
  - delete with confirm stubbed true: the key is gone;
  - no `#note-list` in the page;
  - old notes with blocks (seed a `/cornell` note) still draw their block box.
- [ ] **Step 2: Run it.** Expected: FAIL (`#note-home` missing).
- [ ] **Step 3: Implement** per Behaviour.
- [ ] **Step 4: Run t1.js and t2.js.** Expected: both PASS. Also check 375px for no sideways scroll, with no console errors.
- [ ] **Step 5: Commit** `feat(notebook): the notes home (search, pages, tags), linked from, add #tag?, rename keeps links, delete page`

### Task 3: The dot graph

**Files:**
- Create: `js/graph.js` (IIFE). It defines `window.drawGraph(holder, pages)`.
- Modify: `notebook.html` (load graph.js after links.js), `css/style.css` (canvas size: 420px tall on a computer, 300px on a phone; full width).

**Behaviour:**
- **Dots and lines:**
  - one dot per page;
  - a solid line for each link between two pages;
  - a faint line for each pair that shares a tag (only pairs not already linked);
  - dot radius = `4 + 2*sqrt(links)`;
  - the name is shown next to dots with 2 or more links, and when zoomed in.
- **Forces:**
  - every pair pushes apart;
  - links pull (strong) and shared tags pull (weak);
  - a light pull toward the centre;
  - the speed slows each frame;
  - it stops when it's still, and stops when the home page is hidden (`requestAnimationFrame`, cancelled in showHome / when leaving home).
- **Input (pointer events):**
  - dragging a dot moves it, and it moves the others when let go;
  - dragging empty space pans;
  - the wheel zooms, and so does pinching with two pointers;
  - a tap (moved less than 5px) on a dot opens that page;
  - `touch-action: none` on the canvas.
- **Screen:** sharp on retina (`devicePixelRatio`), and redrawn when the window is resized.

- [ ] **Step 1: Write the failing check `t3g.js`:**
  - seed 3 pages, with A→B linked and B, C sharing `#x`;
  - on home a `canvas` exists, and `drawGraph.last` (a test hook: `{nodes, edges}`) has 3 nodes and 2 edges, 1 solid and 1 faint;
  - after 3 s no node is outside the canvas, and the loop has stopped (`drawGraph.running === false`);
  - a pointerdown/up at A's position opens A;
  - with 200 pages, a frame takes under 16 ms (time 10 steps).
- [ ] **Step 2: Run it.** Expected: FAIL (`drawGraph` undefined).
- [ ] **Step 3: Implement** per Behaviour.
- [ ] **Step 4: Run t1, t2 and t3g.** Expected: all PASS. Then a screenshot on a computer and at 375px.
- [ ] **Step 5: Commit** `feat(notebook): the dot graph of notes (links solid, shared tags faint), drag, zoom, tap to open`

### Task 4: Finish
- [ ] Phone screenshots of the home page, a page with linked from, and a day with a link.
- [ ] Send the new syntax to the study session: canvas force layout, pointer events and pinch, capture-phase click, the `\p{L}` unicode regex, `requestAnimationFrame` start/stop.
- [ ] One fresh reviewer for the whole change, then one fix pass. Then report the rulings and minors.
- [ ] Wait for "push it live".
