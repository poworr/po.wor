# notebook: design

.life becomes **notebook**: a planner plus Obsidian-style linked notes.

## Why
You want notes that connect to each other, the way Obsidian does: `[[name]]` makes a page, tags group pages,
and a dot graph shows how everything joins up. The habit tracker and the todo list aren't needed anymore.

## What you chose

### Step 1: rename and tidy up
- **The name.** .life becomes **notebook**:
  - Page title: "notebook — po.wor". The footer bubble says "notebook" and keeps the • icon.
  - The home page link and the PROJECTS line in js/footer.js change to match.
- **The address.** The page moves to **notebook.html**:
  - life.html sends you on to notebook.html, so bookmarks, the Mac app and the Chrome extension keep working.
  - habit.html also goes to notebook.html (the habit page is gone).
- **The • menu.** It becomes **day, week, month, notes**:
  - The **todo** view is removed. Tasks written on days stay where they are.
  - The **habit** view is removed, and your saved habits are **erased** on every device:
    - from this browser's storage;
    - from export, autosave, the sync file and auto sync.
  - You confirmed: erase them, with no export first.
- **A new study page.** **study.html**, with its own footer icon, holds **japanese practice**, **programming** and **flashcards**:
  - They move there out of the old note view.
  - Each one works the same as it does now.

### Step 2: Notes
- **Opening Notes.** It's in the • menu, with the key ⌥n.
- **The Notes home page.** At the top is the **dot graph**. Under it is a **searchable list** of pages and tags. On a phone they stack.
- **[[links]] work everywhere.** That means day, week and month lines as well as inside Notes pages:
  - `[[trip]]` shows as a link. Tapping it opens the page "trip".
  - If the page doesn't exist yet, it's made: a blank page with no date.
- **Writing a page.** It's the **same editor as a day page**: bullets, headings, **bold**, the / menu.
  - It also keeps the **old note blocks** (cornell, cards, mind map, code …).
- **Your existing notes** become Notes pages with their blocks still working.
- **Tags:**
  - You type `#tag` yourself.
  - **Auto tag**: if a page mentions a word that is already a tag somewhere (e.g. "japanese"), a small "add #japanese?" shows under the page. One tap adds it.
- **Linked from.** Under each page is a list of every page and day that has `[[this page]]`. Each one is clickable.
- **Rename and delete:**
  - Tap the page title to rename the page. Every `[[link]]` to it updates.
  - ⋯ next to the title has **delete page**, which asks first.
- **The graph:**
  - It shows **Notes pages only**, not days.
  - A **solid line** joins two pages when one has `[[the other]]`. A **faint line** joins pages that share a #tag.
  - The dots move gently: they push apart, links pull them together, and they settle into clusters.
  - Bigger dots have more links.
  - You can drag dots, and zoom by pinching or scrolling. Tap a dot to open that page.
  - Built with **our own small canvas code** in notebook's black-and-white Menlo style, with no outside library.
- **Saving and sync.** Notes pages are saved and merged like planner days (the newest version of each page wins). They're included in:
  - export and import;
  - autosave;
  - sync file;
  - auto sync.

### Step 3: month view on a phone
- **The layout.** A small calendar grid, with a dot on days that have lines.
- **Tapping a day** shows its lines under the grid, where you can edit them.
- **On a computer** the month view stays as it is.

## How it goes live
In 3 steps, in the order above. After each step you check it, I push it live when you say so, and then I start the next step.
New syntax goes to the study session for cards, as usual.

## Not doing
- No folders. Pages are connected by links and tags only.
- No days in the graph.
- No "frequent words" auto tags. Only tags you already use are suggested.
- No outside libraries.

## Left to the builder (small calls, you can still change them)
- **Page storage.** Pages live in localStorage under `notes:<name>`, with their own time stamps for sync.
- **Tags.** A tag is `#` followed by letters, numbers, `-` or `_`. Tags are case-insensitive.
- **Search.** It matches page names, tags and text.
- **Link names.** `[[Trip]]` and `[[trip]]` open the same page. The name keeps the case it was first written with.
