# Idea Boards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Today becomes one plain page with pointers, ideas are dragged onto boards that save themselves, and box.html holds every board in tabs you can snap side by side.

**Architecture:** The approved mockup is ported, not redesigned. The saved form and everything about circles in text are plain functions in js/board.js (tested in node). js/idea-board.js is the live board and the pointers, the same file on both pages. js/day-pointers.js joins them to the day's lines, js/box-page.js is the tabs. The old free board, its pen buttons and sum up leave Today.

**Tech Stack:** Classic scripts, no build, no new dependency. Self-checks: `node js/board.test.js`. Pages are checked in Chrome (Playwright), Safari's engine and the iPhone simulator.

**Spec:** docs/superpowers/specs/2026-12-16-idea-boards-design.md. Behaviour reference: docs/superpowers/mockups/idea-boards.html.

## Global Constraints

- Nothing written before changes by itself: old days, `planner:board:<date>` and notes stay as they are until you change them.
- Text is never cut. Typing never moves anything. Every movement but the toss is under half a second and can be caught; reduce motion: only fades.
- Everything the board needs is saved under `planner:` names, so backup, the Mac app's file and auto sync carry it.
- Nothing from a synced file is ever put on the page as HTML.
- Colours only from the theme's variables. Header and footer as on every page.
- Never touch gym files. No `?v=`. `.claude/` is not committed.

## Decisions

| Question | Decision |
|---|---|
| Circled words inside a line | Plain text: `• call ◯⟦mum⟧`. Signs as for ideas: ◯ circle, ◎ dashed, ◌ dotted, □ square. A size on a board: `◯1.4⟦mum⟧`. Read by `show()`, so the week and month draw them too |
| Circled text on an empty place of a day | `planner:float:<date>`, in the board's form |
| A board | `planner:ideas:<id>` = `{"v":1,"name","look","pieces":[{id,x,y,text,shape,size,wide,room,sum,order}],"ink"}` |
| Old day boards | Same form, kept under `planner:board:<date>`, shown in the box, named by date |
| The pen | Two more pointers, only with a board open: draw (P) and eraser (E) |
| ⌘Z | One list for the board and the day's circles: what it was, put back only when nothing changed it since |
| Change made just before leaving a page | `po.wor:unsaved` is set with the change and cleared once the file has it. The next page that opens writes it |
| Open tabs | Remembered on this device (`po.wor:box-tabs`) |

## Review Focus

1. Two devices or tabs change one board: both sides' ideas stay (Task 1 test, Task 2 check).
2. A sync redraws while you hold or write something: it waits (Task 2 and 3).
3. Circling words that cut through `**bold**`, a [[link]] or another circle: the line stays readable (Task 1 tests).
4. The line you were typing on when you press ⌥⌘: your words, caret and selection stay (Task 3).
5. A phone: select without the keyboard, the board over the lower half, writing above the keyboard (Task 5).

### Task 1: The saved form and circles in text

**Files:** Modify js/board.js (keep the reading, pen and merging functions; the page part and sum up go), js/board.test.js, js/planner.js `element()`.

**Produces:** `readBoard(text)`, `writeBoard({name, look, pieces, ink})`, `readInk`, `mergePieces`, `mergeInk`, `thin`, `inkPath`; `SHAPE_OF`, `SIGN_OF`, `MARK` (the pattern); `plainMarks(text)`; `sourceAt(line, shown, at, end)` → place in the line for a place in what's shown; `wrapMark(line, s, e, shape)`, `cutMark(line, n)` → `{line, mark}`, `putMark(line, at, mark)`, `markShape(line, n, shape)`.

- [ ] Tests first: round trip with name and look; broken data gives an empty board; an old day board reads unchanged; a circle over half of `**bold**` takes it whole; cut and put leave one space on both sides; `sourceAt` through bullets, indents, bold and circles; merging as before. Run, see them fail, write the functions, run again: `board: ok`.
- [ ] `element()` draws a circle as `span.mk`, and what is inside bold or a highlight is drawn too.

### Task 2: The live board and the pointers

**Files:** Create js/idea-board.js, css/boards.css. Modify js/backup.js (`po.wor:unsaved`).

**Consumes:** Task 1. `summarizeToIdea` (js/ai.js). A page adapter `window.ideaPage = { live(), day, opened(), closed(), … }`.

**Produces:** `boardsBusy()`, `setTool(name)`, `openBoard()`, `closeBoard()`, `keepBoard()`, `redrawBoards()`.

- [ ] Port from the mockup: springs, measuring, free and list, the dashed box, writing, pencils, AI sum, sizes, dragging, moving circled words, towing, the toss.
- [ ] Add what the mockup had no need for: saving after every change, merging, ⌘Z, delete with the keyboard, the pen, the list of other boards under the name.

### Task 3: Today

**Files:** Create js/day-pointers.js. Modify notebook.html, js/planner.js, js/ideas.js, js/settings.js, js/week.js (circles out of plain titles), css/style.css.

- [ ] Today is one page: the left line, the Today box, the list. The old board's parts, buttons and styles go.
- [ ] Pointers work on the day's rows, also on what was selected while typing.
- [ ] Settings: "show the pointer buttons", off on a computer, on where there's no mouse.

### Task 4: The box

**Files:** Modify box.html. Create js/box-page.js.

- [ ] Cards newest first, delete that asks on the card, the first-board hint, tabs, swipe, snap, picker, remembered tabs.
- [ ] It reads and saves the autosave file and syncs like the notebook. A button back to today.

### Task 5: Check and publish

- [ ] `node` self-checks; Playwright at 1280x800 and 390x780: every gesture, every theme, reduce motion; Safari's engine; the iPhone simulator; old data unchanged.
- [ ] One fresh review of the whole change. Fix what matters.
- [ ] Push live, check the live files, tell the study session the new syntax.

## Not in this plan

Apple Calendar and Reminders (its own step, the permission test first), Goals, Month, Study.
