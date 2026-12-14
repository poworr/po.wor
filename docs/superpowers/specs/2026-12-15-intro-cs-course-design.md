# Intro to CS course page: design

## Why
Your CS plan (OSSU) lists courses with nothing to click or study.
You want to study a little every day, even 1 minute, and see where you are.
This starts with the **Now** course. Later courses get the same treatment when you reach them.

## The course
MIT 6.100L *Introduction to CS and Programming using Python* (Fall 2022, free on OCW). It's the course OSSU picks.
- **26 lectures, in order.** Each has its own page with the video and short "finger exercises" with answers:
  https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/pages/material-by-lecture/
- **6 problem sets**, each due before a set lecture: PSET 0 before lecture 1, PSET 1 before 9, PSET 2 before 12, PSET 3 before 16, PSET 4 before 20, PSET 5 before 25.
  Listing: …/lists/problem-sets/

## What you see
A new **courses** part on the study page (study.html), next to programming, flashcards and japanese practice:

```
study · courses

Intro to CS with Python (MIT)        12 of 160 steps
next: lecture 3 · watch part 2 (25:00–50:00)   [open] [done ✓]

▸ lecture 3: Iteration
  [x] watch part 1 (0:00–25:00)        open
  [ ] watch part 2 (25:00–50:00)       open
  [ ] watch part 3 (50:00–end)         open
  [ ] finger exercises                 open
  [ ] 1-min check: what does range(3) give?
```

1. **"next" is always on top:** the first step you haven't done, with open and done.
2. Every lecture folds open to show its steps. You can tick any step, in any order.
3. Each lecture has 5 steps:
   - 3 watch parts of about 25 minutes. The last one runs to the end of the video.
   - the finger exercises, which link to the lecture page where the answers are.
   - a **1-minute check**: one question I write about that lecture, with 3 choices. Pick one and it says right or wrong, with a one-line why. A right answer ticks the step.
4. **Problem sets** sit before the lecture they're due at. Each has 2 kinds of step:
   - "read PSET n" (10 min);
   - "work on PSET n" (25 min). You can tick it more than once; it counts your sessions, and **finished** ends it.
5. About 160 steps in all: 26 × 5, plus the problem sets.

## Today station
A CS goal (like `OSSU intro CS`) suggests **your next course step**, sized to your time:
- **1 minute:** the next 1-minute check.
- **10 minutes or more:** the next step that fits.

Its **open** link goes to `study.html#courses`.

## Your plan note
The **Now** line in your CS study plan note gets a link to the course page.
You said a Claude session made that note, so it's OK to edit it. It's only this one line.

## Saving
- Your progress is saved as `planner:course:intro-cs` (the steps done and the problem-set session counts).
- My call: a `planner:` name, because only those are backed up and synced. While building, I'll check that nothing treats it as a day or a note.

## Not in this step
- Lessons for other OSSU courses.
- Running Python on the page. The course has you use Python on your Mac.
- An AI tutor.

## Left to the builder
- The exact wording of the 26 check questions. They must match each lecture's topic, and each answer gets checked.
- The styling, which follows the study page's themes.
- New syntax goes to the study session as cards.
