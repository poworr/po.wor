# Intro to CS course page: build plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline, chosen by the user for the last feature too).

**Goal:** a "courses" part on study.html for MIT 6.100L. It shows about 160 small steps with the next one on top, and the Today station suggests the next step.

**Architecture:**
- The data is `study/data/courses/intro-cs.json`.
- The logic is `js/course.js`, a classic script:
  - its pure functions (`stepsOf`, `nextStep`) sit behind a `module.exports` guard so `node js/course.test.js` can test them;
  - its UI is wrapped in `(() => {...})()`.
- study.js routes `#courses` to it.
- js/today.js keeps its own copy of the "next step" logic, which reads the same JSON and the same saved progress.

**Spec:** docs/superpowers/specs/2026-12-15-intro-cs-course-design.md

## Global constraints
- Progress is saved in localStorage `planner:course:intro-cs` = `{"done":[stepId…],"sessions":{"pset1":2}}`. Every change calls `stamp(name)` and `autosave()` (js/backup.js), the way study.js saves cards.
- Step ids: `L3-watch1`, `L3-watch2`, `L3-watch3`, `L3-finger`, `L3-check`, `P1-read`, `P1-work` (P1-work counts as done only when "finished").
- Order: problem set n's steps come right before the lecture it's due at: 0→1, 1→9, 2→12, 3→16, 4→20, 5→25.
- Minutes: a watch part is 25, finger exercises 15, a check 1, reading a problem set 10, working on a problem set 25.
- Links:
  - a lecture page is `https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/pages/<slug>/`;
  - the problem sets are `…/lists/problem-sets/`.
- Push only when the user says "push it live". New syntax goes to the study session.

## Review focus
1. A saved value that's missing or broken JSON: start empty, don't crash.
2. Everything done: "next" says the course is finished.
3. Working on a problem set more than once: the session count goes up, and the step stays not done until "finished".
4. A wrong check answer: show why, don't tick it; a right answer ticks it.
5. 375px width: the steps wrap without overflowing.

### Task 1: data + logic + self-check
- `study/data/courses/intro-cs.json`: `{ id, title, source, lectures:[{n,title,slug,check:{q,choices[3],answer(index),why}}], psets:[{n,before}] }`.
- `js/course.js` exports `stepsOf(course) → [{id, lecture, kind:'watch'|'finger'|'check'|'pset-read'|'pset-work', text, minutes, link}]` in the order above, and `nextStep(course, progress, maxMinutes = Infinity) → step | null` (the first step not done that fits in `maxMinutes`).
- `js/course.test.js` asserts:
  - 26 lectures → 130 lecture steps + 12 problem-set steps = 142;
  - the first step is `P0-read`, and `P1-read` comes right before `L9-watch1`;
  - nextStep skips done steps;
  - `nextStep(…, 1)` returns a check;
  - everything done → null;
  - every check's answer is 0–2 and it has 3 choices.

### Task 2: the page
- study.html: a `courses` button and `<section id="courses-view" hidden>`, then `<script src="js/course.js">` before js/study.js.
- study.js: `showPart` hides or shows `courses-view`; `open('courses')` calls `go('#courses')` and `window.drawCourse()`; `route()` accepts `courses`.
- The UI shows:
  - the title and "N of 142 steps";
  - a "next" bar with open and done;
  - each lecture as a `<details>` (open on the one holding the next step), with a checkbox row per step and an open link;
  - each check with 3 choice buttons, then right or wrong plus the why;
  - each problem-set work step with "+1 session (N so far)" and "finished".

### Task 3: Today station
- js/today.js taskFor 'cs': if `data.course` exists, suggest the next course step that fits the minutes (1 → the next check), linked to `study.html#courses`. Otherwise keep the OSSU course.
- studyData() also fetches `study/data/courses/intro-cs.json` and reads `planner:course:intro-cs`.
- today.test.js gets asserts for this.

### Task 4: plan note + hand-over
- The CS study plan note's "Now" line gets `https://poworr.github.io/po.wor/study.html#courses`, through the powor-notes skill, then pushed to Chrome.
- New syntax goes to the study session.
