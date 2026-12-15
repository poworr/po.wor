# Habit tracker on the month: design

## Why
You want daily habits in coding, CS, music, journaling and reading, even 1 minute a day.
The month already has habit columns that you tap by hand. They don't know what you actually did, or how long you've kept going.

## What changes on the month (the right page)

```
            🔥5  🔥2  🔥0  🔥9  🔥12      ← streak, under each icon
            code  cs  music journal reading  gym
TUE 15       ×    ×          ×      ×        ×
WED 16                                    
 …
            14    6    3    15     18       9   ← done this month
```

1. **Auto-tick.** A day's square shows × when that day's page has a **done task (`×` line)** of the same kind.
   - The kinds and keywords are the Today station's (js/today.js `kindOf`): code (c, python, code, program), cs (ossu, cs, computer science), music, journal, reading.
   - The habit's name decides its kind: "code" or "C and Python" → code, "reading" → reading.
   - A habit of kind "other" (gym) only gets × when you tap it, as now.
   - **Journal is different** (your change, Dec 15): anything written on that day's page ticks it, not only a done task.
   - My call: worked out each time, **not saved**. Untick the task and the × goes away.
   - Your own taps still work. A tapped × or – is saved as now, and a tapped × always counts.
   - An auto × looks the same as a tapped one, but its tooltip names the task, e.g. "from: C lesson: a pointer".
2. **Streak** (🔥N under each habit's icon): the done days in a row, counting back from today.
   - Today counts once it's done, but **never breaks the streak while it isn't over**.
   - A skip (–) neither breaks the streak nor adds to it.
   - It carries across months by reading earlier months. It matches the habit by id, then by name, because a new month copies the month before's habits.
   - My call: it looks back at most 365 days.
3. **Count** (a number at the bottom of each column): the done days this month, auto and tapped together.
4. **"+ the 5 habits"**: one button in the + box adds code 💻, CS 🧠, music 🎵, journal ✍️ and reading 📖.
   - It skips any you already have of that kind (your reading column stays as it is).

## Phones and themes
Streak and count use the same small type as the hour labels. In blueprint they use the drafting letters. On a phone they sit in the same column width; the numbers are short (≤3 characters).

## Approaches
- **Worked out from your pages each time: picked**, because it's always right and nothing goes out of sync.
- Saving an auto × when you tick a task: rejected. It goes stale when you untick or edit, and it would need sync changes.

## Not in this step
Week goals ("3× a week"), reminders, charts.

## Left to the builder
- Exact placement and sizes in each theme.
- The self-check for the streak (skip, today not over, across months) and for kind matching.
- New syntax goes to the study session as cards.
