# po.wor

## Study every new syntax
Whenever code on this website (or any new website) uses a syntax that isn't in the study app yet
(`study/data/*.json`), add it there:
- a card in the right language file, with a short example taken from the website
- a "remember" tip (a memory hook for how to remember the syntax)
- a lesson when the syntax fits a small task

If another session owns `study/`, send it the list instead of editing it yourself.

## Every page under po.wor
Every new page gets the same header and the same footer as index.html:
the footer icons at the bottom left come from js/footer.js (load it on every page), and the footer
is hidden until you point at the bottom. Every new project or page gets a line in PROJECTS in js/footer.js.

## Ponytail: the smallest change that fully works

Every coding task follows Ponytail (github.com/dietrichgebert/ponytail, MIT). If the `ponytail` skill is installed, load it at the full level; if not, follow these rules.

Before writing, list every place the change must reach (callers, tests, fixtures, config) and what it could break. Then take the first option that fully works:
1. Does it need to exist? Skip features and options nobody asked for; name them in one line.
2. Already in this codebase? Use it the way the surrounding code does.
3. Standard library or platform feature? Use it.
4. A dependency that's already installed? Use it. Never add one for a few lines.
5. One line a reader gets at a glance? Write one line.
6. Otherwise, the minimum code that works.

- Finish every part the change needs: callers, tests and fixtures it breaks.
- No abstraction, option, config or "for later" code nobody asked for. Deleting beats adding. Keep the codebase's structure and conventions.
- New non-trivial logic gets one small test or self-check.
- A shortcut with a known limit gets a comment: `shortcut: <the limit>, <when to upgrade>`.
- Never cut: input validation, error handling that prevents data loss, security, accessibility, anything the user asked for.
- End the reply with one or two lines: what you skipped or didn't check, and any risk.

Only the user can turn it off ("stop ponytail") for a session.
