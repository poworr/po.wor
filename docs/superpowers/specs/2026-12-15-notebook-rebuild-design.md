# The notebook, rebuilt

Status: approved on 15 Dec 2026. Parts 1 to 4 are live. Part 5 (study) was dropped on 25 Dec 2026; the next work is [the simpler notebook](../plans/2026-12-25-notebook-simplify.md).
Plans: Part 1, Today: docs/superpowers/plans/2026-12-15-notebook-part1-today.md
Part 2, Week: docs/superpowers/plans/2026-12-15-notebook-part2-week.md
Part 3, Goals: docs/superpowers/plans/2026-12-16-notebook-part3-goals.md
Part 4, Month: docs/superpowers/plans/2026-12-16-notebook-part4-month.md
Part 5, Study and focus: docs/superpowers/plans/2026-12-17-notebook-part5-study.md
Idea boards, 16 Dec 2026 (live): docs/superpowers/specs/2026-12-16-idea-boards-design.md. They replace the free board on Today, and come before Part 3.
Lines marked **(my call)** were not said by the user. They are proposals to correct.

## Why

The user wants one notebook that feels productive: think freely, see what to do today, plan the week,
build habits, study, and get closer to their goals a small step at a time. It should look simple and plain,
move smoothly, and work the same on the website and in the Mac app. They want this to be the last big change.

**It has failed if** it looks busy, the list piles up and feels heavy, the board is awkward to write on,
or anything already written gets lost.

## Not doing

- Zooming, pictures on the board, sharing with other people.
- A second AI service. It uses what is there: Chrome's AI, Ollama on the Mac, or the user's own key.
- Reminders or notifications. Connecting to Google Calendar.

## Approaches

1. **Rebuild part by part (picked).** Keep saving, sync and typing; replace one screen at a time and delete the old code
   with it. Something usable after each part, and easy to undo. Old and new sit side by side for a while.
2. Start fresh and switch at the end. Cleanest code, but nothing to use until the end, and sync and phone typing must be proven again.
3. A ready-made board library. Fast start, but heavy, looks foreign, and may need a paid licence.

## The whole thing

Views: **today, week, month, goals, study, notes**, in one visible row at the top, the same look as the study page's tabs.
Today they hide behind one dot. **(my call)** The keys ⌥d ⌥w ⌥m ⌥n stay; goals gets ⌥g and study ⌥s.

### Part 1: Today

- A free board with the day's list beside it. A button hides the list, and the board fills the screen. The choice is remembered.
- Write line by line like in a terminal: Enter starts the next line right under it, and every line can be picked up and moved anywhere.
  Click an empty spot to write there. Select it to circle it (◯ ◎ ◌ □), as now.
- A pen: draw with a finger or the mouse, an eraser that takes a whole line, undo, done. Added on 15 Dec at the user's request.
  Sum up doesn't read drawings.
- The list is today's page exactly as it is now: same bullets, same keys, same saved text. Old days open as before, with an empty board.
- **Sum up** reads the pieces on the board that were not summed yet, and adds tasks (•), events (○) and notes (–) to the list.
  The board stays as it was. One undo takes all the new lines back out. **(my call)**
- With no AI on the device (usually the phone), sum up says so and offers to copy the pieces into the list as notes. **(my call)**
- Phone: swipe between board and list. The board is the same size as on the Mac and is panned with a finger. **(my call)**
- Plain background. The blueprint look stays a choice in settings. **(my call)**
- Deleted with this part: the ideas board, the index, themes and the weekly card (most of js/scan.js, themeIdeas in js/ai.js).
  A saved idea stays in its page as text. Circling stays.

### Part 2: Week

- A tray, "this week", over the seven days. Drag a task onto a day and it joins that day's list. Drag it back to take it out.
- The week opens on the hours, like a calendar; a button switches to the plain list. An event or task with a time sits at its hour; one without sits on top of the day.
- Click an empty hour to write there (drag down to make it longer). Drag a block to another hour or day: it keeps its length. Pull its top or bottom edge to stretch it, a quarter of an hour at a time. On a phone: tap an hour to write, tap a block first, then pull its edge.
- A task not done by the end of its day shows in the tray the next day, to be planned again. The old day isn't rewritten by itself;
  once the task is planned, it stays visible there, marked as moved. **(my call)**
- Only tasks from the day this part ships and later move to the tray, so old ones do not flood it. **(my call)**

### Part 3: Goals

- A goals page. Write a paragraph or a few words. The existing Goals note becomes this page.
- **Build the path** turns a goal into ordered small steps, each 25 minutes or less, the first 5 or less. Every step can be edited,
  moved or deleted. Nothing is replaced without asking. **(my call)**
- Each day, Today suggests up to 3 next steps that fit the time the user has. Tap one and it joins the list. Nothing is added by itself.
- Done on the list means done on the path, and the matching habit ticks itself, as now.
- The path is saved and synced, so the phone shows it without needing AI.
- Deleted with this part: the Today station box (js/today.js), replaced by these suggestions.
- Built 2026-12-16 ([plan](../plans/2026-12-16-notebook-part3-goals.md)). The suggestions are one line over the list, so they take no space from it.

### Part 4: Month

- One page, two sides. On the right: habits and sleep, as now. On a phone, swipe between the sides.
- The left side has a switch: **calendar**, or **list**, the dates with what was written each day, exactly as it is now.
  The last one used is remembered. **(my call)** In list, each date stays level with its habit row, as now.
- The calendar shows events and the number of tasks. Tap a day to add to it or open it, in any month ahead.

### Part 5: Study and focus, then the last clean-up

- Study moves into the notebook. A subject has notes, flash cards and a path like a goal's. Programming, Japanese and the CS course
  are subjects from the start, with everything they have now. "Add a subject" makes a new one.
- **Focus** shows one step at a time for a subject, a goal or today's list, one tap away from any view.
- study.html keeps working: it sends old links to the right place in the notebook.
- The practice lessons (study/data/lessons.json, each with a task and a challenge) open inside the notebook. Today only the old study app shows them, so this comes before it is deleted.
- Deleted: the old study app (study/public, study/server.js, its packages). First move the picture js/study.js still loads from there,
  and agree it with the "Syntax study app" session, which works in that folder. study/data stays.
- The note blocks and the dot graph stay: the user chose to keep them.

## How it is saved

- Pages stay as they are: `planner:2026-12-15` is the day's text. Nothing old is converted.
- New things get their own `planner:` names, so export, autosave, the Mac app's file and auto sync carry them with no new code:
  `planner:board:2026-12-15` (pieces with place, text, shape, summed or not), `planner:tray`, `planner:goals`, `planner:subject:<id>`.
- The newest change wins per name, as now. Editing the same board on two devices while one is offline keeps only the newer one.
- Unfinished tasks are read from the past days each time, not copied, so two devices can't make two of one or overwrite finished work.

## The Mac app

It shows this same page in Safari's engine, with Python saving to iCloud Drive. No second version. Every part is checked in that
window, because its engine differs from Chrome. Ollama already allows the app's address.

## Feel

- Simple and plain: black, white, greys, the website's own fonts: Menlo in the notebook and study, Lucida Grande on home and the box page. Study follows the notebook,
  not the other way round (the user's words). No boxes where space is enough.
- **Every page matches the same theme** (the user's words). One theme, picked once in settings, with one font, one set of colours, one
  button and one spacing, shared by every view. Study, which is always white today, follows it too. Home and the box page get the
  same font and colours. **(my call)** The gym app keeps its own look: another session is building it. **(my call)**
- What you drag stays under the finger, and can be caught again while it settles. Changes take about a quarter of a second and
  can be interrupted. Keys never animate. Reduced motion is respected.
- Only position and opacity are animated, so it stays smooth.

## Biggest risks

1. **The AI on the Mac is small** (gemma3 4B). Good enough for sorting; its goal paths may be weak. Try both on real notes first,
   before building the screens. If paths are weak, use a better model, or the user's own key.
2. **Writing on a phone board** with the keyboard open. Test it on a simulated iPhone before finishing Part 1.
3. Other sessions push to main. Fetch before each part, and never touch the gym files.

## Done means

For each part: works in Chrome, in the Mac app and on a simulated iPhone; old days, notes and habits open unchanged; a board made on
one device arrives on the other; it looks right in every theme; nothing overlaps or scrolls for nothing; the code it replaced is gone and the whole is lighter than before
Part 1, not counting study/data. The user tries each part before the next begins, and nothing goes live without "push it live".
