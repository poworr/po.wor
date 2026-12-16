# Idea boards, and Today as one plain page

Status: approved 16 Dec 2026, then changed while trying the mockup (mockups/idea-boards.html). Where this file and "Changed with the mockup" differ, that part wins.
It replaces "Part 1: Today" in 2026-12-15-notebook-rebuild-design.md where the two differ, and comes before Part 3 (Goals).
Lines marked **(my call)** were not said by the user. They are proposals to correct.

## Why

The free board beside the list splits the day in two. The user wants the day back as one place to write line by line, like a terminal.
Ideas then get picked out of that writing, gathered on a board of their own, and kept in a box to look at and change later.
It should "look simple but full of fun animation" (the user's words).

**It has failed if** writing on Today feels any different from writing a list, if picking ideas takes more than a click each,
if an animation ever makes the user wait, or if anything already written is lost.

## Changed with the mockup (the user's words, 16 Dec 2026)

- **Select** is a black arrow, not a ring. It selects any text, from one word to many lines. Dragging it onto the board makes one idea.
- An idea is plain text. No circle or outline unless a pencil draws one.
- The board has its own pointers, each with its own look: **hand** (move, write), **AI** (sum the selected text or a clicked idea: short words on top, the user's own words kept), and four **pencils** (circle, rectangle, dashed, dotted) round some words or a whole idea. They work in free, snap, list and in the box.
- Today has the same pointers: the AI one and the pencils work on its lines too, on some words, a whole line, or across lines. It has one more, **make tasks** (T): small tasks from the text, to pick and add below it. On a computer the pointers replace the small bar that came over selected text; notes, the week, the month and phones keep that bar.
- **Hold ⌥⌘** and the pointer is the main one at once: the black arrow that selects text and drags it to the board. Nothing pops up. Letting go keeps it. (The user's way.)
- **⌥⌘ with ↑ or ↓** changes the pointer. No list and no buttons appear: the pointer itself is the only sign. (The user's words: "I don't want to see anything... just the pointer change".) It always counts from the main one: ↓1 AI, ↓2 circle, ↓3 rectangle, ↓4 dashed, ↓5 dotted, ↓6 make tasks, ↓7 hand. Text already selected gets the pointer's work when the keys are let go. Esc goes back to the hand and to the line you were on. Letters (H S A C R D O T) work when you aren't typing. ↑ ↓ because Chrome keeps ⌥⌘← → for switching tabs. Another shortcut that starts with ⌥⌘ changes nothing.
- **Settings: "show the pointer buttons"**, off by default. On, a row of the pointers shows on the day and on an opened board, plus the "add" button. On a phone it starts on, as there are no keys there. **(my call)**
- **Done with a pointer:** click anywhere it has nothing to do (beside the words, an empty place) and you are writing again. With the black arrow, a plain click on text puts you right there. Esc still works.
- **Drag the board away:** by its top or any empty place on it, in any direction. Past about 140px, or with a quick throw, it goes; less than that it springs back. With ideas on it, it flies into the box (the lid opens to say so), so nothing is lost. **(my call)** An empty board just leaves. In the box it goes back to its place on the shelf.
- **Movement is firm and natural** (the user: "snapping and natural as much as possible"). Under the hand things follow exactly; let go, they go on a little the way they were thrown and click into place in about a quarter of a second, with hardly any wobble. Three springs for nearly everything: SNAP (to a place), DROP (let go by hand), HOP (done). In free, an idea let go within 12px of another's left edge, top, or the gap above or below it lines up with it. **(my call)**
- Anything marked with a pencil has a corner grip: text and shape grow or shrink together.
- Every idea has a handle on its right edge for longer or shorter lines. The letters keep their size.
- Sizes and line lengths show in free. The list stays even. **(my call)**
- Write on the board: click an empty place, or click an idea to go on with it. Esc or a click away ends it. In list, Enter starts the next idea; elsewhere it starts a new line. **(my call on the keys)**
- **Tabs in the box** (the user: "open many tab as much as possible… swipe to create more tab just like browser app like dia"). Every opened board is a tab in one plain row. Swipe sideways between them; swipe past the last one, or click +, for a new board. An empty board goes when you leave it. Tabs stay open when you go to Today and back. **(last one: my call)**
- **Snap a board left, right, top or bottom.** Drag its tab, its card, or the board by its top; a grey area shows where it goes. Alone, it takes half and the other half asks "what goes here?". Beside others it goes in next to them, as long as each stays big enough to use. Dragged up to the box, or ×, it closes and stays in the box.
- **Text is never cut** (the user: "I want to see full text"). In the list a row is as high as its idea, and the board scrolls. The small pictures in the box show the whole board.
- **What's circled can be moved,** on the day and on a board. Near words a small line shows the gap it will click into, with a space on both sides. On an empty place it stays there, or clicks into the dashed box when one is near. With ⌥ held it goes exactly where you let go. From the day to a board it's a copy; inside the day or a board it moves. **(copy: my call, as with Select)**
- To save for the real one: a circled text on an empty place of the day needs its own place in the day's data. Decide in the plan.
- **Apple Calendar and Reminders sync both ways** (the user: "I want it to sync seamlessly"). Its own step after the boards, through the Mac app (js/apple.js, app/apple.py). Approved 16 Dec 2026, off until you turn it on in settings. Apple shows from 7 days back to 60 ahead; reminders without a day stay in Apple; repeating events are changed in Apple:
  - A task (•) is a reminder, an event (○) is a calendar event. Notes (–) and ideas stay in po.wor.
  - New, changed, ticked off or moved to another day on one side: the same on the other, by itself, while the Mac app is open. On opening it catches up.
  - Changed on both sides: the newest wins. Deleted in po.wor: asks before it deletes in Apple.
  - Things made in po.wor go to a calendar and a list of their own, both named "po.wor".
  - Limit: a web page can't reach Apple's apps. Changes made on the website or phone reach Apple when the Mac app is next open.
  - First a small test that macOS gives this app permission. Nothing else is built on it before that works.

## Not doing

- Sharing boards, pictures, zooming, boards inside boards, sorting ideas with AI.
- Links between a line and its copy: changing one doesn't change the other (the user's choice).

## Today

- One page, full width, the same lines, bullets and keys as the list has now. Enter starts the next line.
- Gone from Today: the free board, the pen, hide list, the phone's board/list swipe, and sum up (the lines are already the list).
- The "left from before" line and the Today box stay as they are.

## Select

- A **select** button beside the date. The pointer changes to a ring, and lines light up under it. Clicking a line picks it instead of typing on it.
- Click a picked line again to let it go. Esc or **done** ends it, and the pointer is normal again.
- The first pick opens the idea board beside the page. Drag any picked line onto it, and it lands where it's dropped.
- The line stays on the day, unchanged. The board gets a copy of its words, without the bullet. A circled idea keeps its circle. **(my call)**
- Without dragging: **add picked** puts all the picked lines on the board. For the phone, where the board opens over the lower half, and for the keyboard. **(my call)**
- Select works on any day, not only today. Not on the week, month or notes for now. **(my call)**

## An idea board

- It saves by itself from the first idea on. An empty board isn't kept.
- Its name is the first idea's words until you type another. **(my call)**
- The name opens a short list of your other boards, so ideas from different days can go on one board. **(my call)**
- It's a board you move things on freely, with a guide you can follow or ignore. Near another idea (or the board's top left corner, for the first one) a **dashed box** shows a tidy place beside, under or over it, in exactly the size of what you're holding. Let go close to the box (it turns dark) and the idea clicks in. Anywhere else, thrown, or with ⌥ held, it stays where you put it. (The user, with a picture of the dashed box: "the guideline size and the text size should be the same. but I also could just ignore the guideline and put whatever I want.") The same box helps circled text on an empty place of the day.
- One word at the top, **list**. Click it and the board becomes a list, one idea a line, drag to change the order; click it again and every idea is back where it was. The board remembers which. (The user: "I just want the list and when I click on the list the list turn on.")
- On a board too narrow for an idea's place, ideas move in and under each other, so none overlap. Their own places come back when it's wide, unless you arrange them there. **(my call)**
- You can write, change, circle and delete ideas on the board, with undo. The pen works in free. **(my call)**

## The box

- box.html shows every idea board as a small picture of itself with its name and date, the newest change first.
- Click one to open it full size and change it. Back returns to the box.
- Delete a board there. It asks first. **(my call)**
- The boards already written on a day show here too, named by their date. Nothing in them is converted.
- With no boards yet, it says how to make the first one.

## Look and movement

Simple to look at: black, white and greys, the notebook's font, no shadows or boxes that don't help. The fun is in how things move.
The moments, all **(my call)**:

1. **Pick:** the ring follows the pointer, and a line gives a small hop with a circle drawing itself round it.
2. **Lift and drop:** a dragged idea lifts and tilts with the speed of your hand, then clicks into place on the board.
3. **List on and off** is one movement. Every idea glides from its old place to its new one.
4. **Save to the box:** closing the board shrinks it and tosses it into the box icon. The lid opens and shuts, like the P does now.
5. **Open the box:** the boards pop up out of it, and the one you click grows into the full board.

Rules that keep it from getting in the way:

- Typing never moves anything. Keys change things at once.
- Each movement is under half a second, can be caught halfway, and never blocks a click. Only the toss is longer, and you can go on working during it.
- Only position, size, tilt and opacity move, so it stays smooth on the phone.
- With the computer's "reduce motion" on, things only fade.

## How it is saved

- `planner:ideas:<id>` = `{"v":1,"name","look","pieces":[…],"ink":[…]}`. The `planner:` name means backup, the Mac app's file and auto sync carry it with no new code.
- A piece is as on the board now, plus its order in the list. So no look overwrites another.
- Two devices changing one board: merged piece by piece, as the day's board does now.
- `planner:board:<date>` keeps its name and stays as it is until you change that board in the box.

## The Mac app (the user's request)

- The po.wor app gets all of this too: Today, select, idea boards, the box and the movements. It shows these same pages, so there is no second version to write.
- The box page has to read and save the notebook file in iCloud Drive itself, as the notebook does. Today it loads nothing that saves.
- A change made just before leaving a page is saved before the page goes.
- The app's window has no back button, so an open board has its own button back to the box.
- Every movement, the ring pointer and dragging are tried in the app's engine (Safari's), not only in Chrome.

## Approaches

1. **Reuse the board's code (picked).** js/board.js already drags, writes, circles, draws, undoes and merges. It moves from Today to the idea board, and loses sum up and the list beside it.
   The box page loads the same file, so a board works the same in both places.
2. A new, simpler board. Less to carry, but the dragging and phone typing that were tested and fixed would have to be proven again.
3. Keep ideas as lines of text with a board drawn from them. Nothing new to save, but text can't hold a free place or a drawing.

## Done means

- Old days open unchanged, and every board already written is in the box.
- Works in Chrome, the Mac app's engine and a simulated iPhone, in every theme, by mouse, finger and keyboard.
- Every movement is caught halfway once in testing, and checked with reduce motion on.
- The code Today no longer uses is gone.
- Nothing goes live without "push it live".
