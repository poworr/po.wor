# Make tasks from selected text: design

## Why
You write what you want in a line, or in long sentences about your goals.
You want help turning that into real, doable tasks, without having to plan it yourself.

## What you do
1. Select the text, in a day or a note.
2. The bar that already appears over a selection (js/ideas.js: ◯ ◎ ◌ □ and Sum to idea) gets one more button: **Make tasks**.
3. The AI reads your text, plus your `Goals` note as background. A box opens right under your text with **4 to 6 tasks**, each with a time.
4. Tick the ones you want and press **add N below**. They go into the page right under the text you selected, as `• task (Nm)` lines.
5. **again** asks for a different set. **close** closes the box.

## What makes the tasks "real and doable" (the AI is told)
- Each task is one concrete action you could start right now, and takes 25 minutes or less.
- The first task takes 5 minutes or less, so it's easy to start.
- Use what you wrote: your time ("only evenings"), your level, your words.
- Bigger goals become the next few steps, not the whole plan.
- My call: the AI's answer is JSON, checked the same way as the Today station's (capped at 60 minutes, text needed).

## When there's no AI
**Make tasks** only shows when an AI can run on the device (the same check as the Today station). With no AI, there's nothing to understand long sentences with, so the button stays hidden.

## Approaches
- **A button on the selection bar: picked.**
- Sending it through the Today box: rejected, because it works only on today.
- Always adding to today: rejected. You picked "below your text", so the tasks stay next to what they came from.

## Not in this step
- Editing a task's text before adding it. You can edit the line after it's added, like any line.
- Scheduling tasks on other days.

## Left to the builder
- Where the box sits: under the selected line, inside the page.
- The keyboard shortcut, if one fits next to ⌘⇧I.
- New syntax goes to the study session as cards.
