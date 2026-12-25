# Notebook: simpler (25 Dec 2026)

Status: agreed with the user, waiting for "go". Notebook only: never touch gym or index.html (po.wor home).
Replaces the Part 5 study plan (2026-12-17-notebook-part5-study.md), which is dropped.

## Decisions (the user's answers)
- Idea box: a new plain page for idea boards; existing boards move into it; box.html stays as an empty box for the future portfolio.
- Notes page: removed. Every note becomes an idea board, the two Claude notes too
  (planner:note:mxms8d4x "Claude index", planner:note:mxn55yp5 "Claude: what it uses").
  So the powor-notes skill (notes.py) and the global CLAUDE.md must write boards instead of notes.
- Study: deleted completely: study.html, study/, js/study.js, the Today box's course steps (js/course.js),
  the Japanese part (js/japanese.js, check what it is first), the study link, option+S, the po.wor CLAUDE.md
  "Study every new syntax" rule. Part 5 plan dropped. All stays in git history.
- Menu: only the date with ‹ › shows; today · week · month appear when you point at ⋯ next to the date.

## Steps, in order
1. Chrome: no hover header, no footer on notebook.html; ⋯ menu beside the date; option+←/→ cycles day, week, month only.
2. Goals into settings: plain text; the AI pointer sums it up; task suggestions keep using it.
3. Remove notes page: convert every note to a board (keep the old note data until the user checks), update notes.py + global CLAUDE.md.
4. Idea box page: new plain page, move boards, box.html left empty; select text in Today → drag into the idea box.
5. Today: drag an old unfinished task from the past tray into today.
6. Week: drag a block's bottom edge to make it longer in the hours view.
7. Month (already redesigned locally): circle around today's date, more room around habits, make "add on a day" easy to find.
8. Delete study (files, links, course steps, Japanese part, CLAUDE.md rule).
9. Tests, Safari-engine check, a fresh reviewer, before/after pictures. Push only on "push it live".
