# Today station: design

## Why
When you open the computer, you should know what to do today without having to think about it.
The goal is to build daily habits in coding (C, Python), computer science (OSSU), music, journaling and reading.
Even 1 minute counts.

## What you see
A fold-out box at the top of the notebook's **day view, only on today**:

```
┌ today ─ I have [1] [10] [30] [60+] ────────────┐
│ steer: tired, music today              (opt.)  │
│ [ ] make a 4-bar loop            10m  music    │
│ [ ] C lesson: a pointer           5m  code     │
│ [ ] read 2 pages                  1m  reading  │
│ [add 2 to today]   [ask AI]   [goals]   [hide] │
└────────────────────────────────────────────────┘
• make a 4-bar loop (10m)
• C lesson: a pointer (5m)
```

1. Pick how much time you have: 1, 10, 30 or 60+ minutes.
2. You get 3 to 5 suggestions that add up to roughly that time. They spread across your goals: one per goal before any goal gets a second.
3. Tick the ones you want and press **add to today**. Each one goes into today's page as a normal `• task (Nm)` line.
4. **Hide** folds the box away for today only.

## What you write
- **Goals:** a note named `Goals`, one goal per line, for example `learn C`, `learn Python`, `OSSU intro CS`, `make music`, `journal`, `read a book`.
  - **[goals]** opens that note.
  - My call: a plain note, so it syncs, backs up and is editable with what already exists.
- **Steer line:** optional, typed into the box each day, like `tired, music today`. It's kept for that day only.

## Where suggestions come from
Approaches considered:
- AI only: rejected, because there are no suggestions on the phone or in the Mac app.
- Built-in only: rejected, because it can't understand the steer line.
- **Built-in, with AI on top: picked by you.**

**Built-in (always works).** Each goal line is matched by keywords:
| Goal has | Suggestion |
|---|---|
| c / python / code | the next lesson in that language you haven't solved (`study/data/lessons.json`; solved = localStorage `study-solved`). It links to the study page |
| ossu / cs / computer science | the next course not ticked Mastered in `ossu.json`: "study <course> for N min". It links to the course |
| music | sized to the time: 1m "hum a melody idea", 10m "make a 4-bar loop", 30m+ "work on a track" |
| journal | 1m "one line about today", 10m "write a page" |
| read / book | about a page a minute: "read N pages" |
| anything else | "work on <goal> for N min" |

**[ask AI]** sends your goals, the steer line, your time and the next lessons and courses to the AI the notebook already uses (`askAI` in js/ai.js: Chrome AI, then Ollama, then Claude with your key). It gets back the same kind of list, as JSON. The button only shows when one of those can run.

## Not in this step
- A habit tracker or streaks. That's the next project.
- New lessons. That's the CS / C / Python lessons project.
- A popup when the computer starts. The notebook already opens on today.

## Also going up
`study/data/ossu.json` and its line in `study/data/langs.json`, as you asked.

## Left to the builder
- Exact keyword lists and how wording varies.
- Box styling: it follows each theme, like the day page.
- New syntax goes to the study session as cards.
