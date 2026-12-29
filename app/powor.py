# powor.py: the po.wor planner as a Mac app.
#
# The app doesn't redo the planner. It opens a Mac window (pywebview, using Safari's engine)
# and shows the same page as the website: notebook.html (planner and notes) from the po.wor folder.
# Python's job is the notebook: it reads and writes one file in iCloud Drive,
# the same file the website's autosave uses. So you can write in the app or in Chrome.
#
# Run it:        python3 app/powor.py
# Make the app:  sh app/build.sh   (then Notebook.app is in your Applications folder)

import threading            # a lock, so two saves never write the file at the same time
from pathlib import Path    # paths that join with /, like folders
import webview              # pywebview: a Mac window that shows web pages
from AppKit import NSCursor                # the Mac's mouse pointer
from PyObjCTools import AppHelper          # runs something on the window's own thread

import apple                # apple.py, next to this file: Apple Calendar and Reminders


# ===== Where things are =====

# The notebook in iCloud Drive (the website's autosave writes the same file)
ICLOUD = Path.home() / "Library" / "Mobile Documents" / "com~apple~CloudDocs"
SAVE_FILE = ICLOUD / "po.wor" / "po.wor-autosave.json"

# The website's folder: one folder up from this file (app/ is inside po.wor/)
SITE = Path(__file__).resolve().parent.parent

# Where the window keeps its own copy (like a browser's storage), so it's there next time
STORAGE = Path.home() / "Library" / "Application Support" / "po.wor"


# ===== What the page can ask Python to do =====
# In the page's JavaScript these are  window.pywebview.api.load()  and  .save(text)
# (js/backup.js uses them when it runs inside the app), show_pointer() (js/idea-board.js), and apple_allow, apple_read and apple_write (js/apple.js).

class Notebook:
    """Reads and writes the notebook file for the page."""

    def __init__(self):
        self.lock = threading.Lock()

    def load(self):
        """The whole file as text, or "" if there's no file yet."""
        if SAVE_FILE.exists():
            return SAVE_FILE.read_text(encoding="utf-8")
        return ""

    def save(self, text):
        """Write the whole file.
        First into a hidden file next to it, then swap: so the notebook is never half written,
        even if the app quits in the middle."""
        with self.lock:
            SAVE_FILE.parent.mkdir(parents=True, exist_ok=True)   # make iCloud Drive/po.wor if it's missing
            temp = SAVE_FILE.with_name(".po.wor-autosave.tmp")
            temp.write_text(text, encoding="utf-8")
            temp.replace(SAVE_FILE)

    def show_pointer(self):
        """Safari's engine hides the mouse at every key until it moves. You picked a pointer with a key: show it now."""
        AppHelper.callAfter(NSCursor.setHiddenUntilMouseMoves_, False)

    def apple_allow(self):
        """Ask macOS for Calendar and Reminders (it shows its own questions, once)."""
        return apple.answer(apple.allow)

    def apple_read(self, first, last, ids):
        """Events and reminders from day first to day last, and the ones with these ids."""
        return apple.answer(apple.read, first, last, ids)

    def apple_write(self, change):
        """Add, change or remove one event or reminder."""
        return apple.answer(apple.write, change)


# ===== The window =====

webview.settings["ALLOW_DOWNLOADS"] = True   # so "export" can save a backup file

window = webview.create_window(
    "Notebook",                        # the title on top
    str(SITE / "notebook.html"),           # the first page
    js_api=Notebook(),                 # what the page can call
    width=1100,
    height=800,
    text_select=True,                  # select text (the right-click menu needs it)
)

webview.start(
    http_server=True,                  # show the pages through a small local server, like a website
    http_port=8765,                    # always the same address, so the window's storage stays the same
    private_mode=False,                # remember what's saved between launches
    storage_path=str(STORAGE),
    user_agent="po.wor-app",           # tells js/backup.js it's inside the app
)
