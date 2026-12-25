// settings.js: the settings box of the notebook (notebook.html #settings-box), only on the notebook.
// Open it with the faint gear at the bottom right or ⌥, ; esc or a click outside closes it.
// In it: the theme (js/theme.js, it colours every page), autosave and export / import (js/backup.js),
// auto sync (js/sync.js runs its own button and box), the sync file on a phone (js/backup.js phoneSync),
// the Ollama model (js/ai.js runs its own row) and the cloud AI keys (js/cloud-ai.js).
// The notebook does the saving (js/planner.js): it writes the autosave file after every change. Here you only turn things on.

(() => {

const $ = (id) => document.getElementById(id);
const say = (text) => { $('settings-message').textContent = text; };

// ===== The box =====
const box = $('settings-box');
function openSettings(on) {
  if (on && !box.open) { say(''); box.showModal(); }
  else if (!on && box.open) box.close();
}
$('settings-gear').addEventListener('click', () => openSettings(true));
$('settings-close').addEventListener('click', () => openSettings(false));
box.addEventListener('click', (event) => { if (event.target === box) openSettings(false); });   // the dim space around it
// ⌥, (event.code: on a Mac, option + comma types ≤)
document.addEventListener('keydown', (event) => {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.code !== 'Comma') return;
  event.preventDefault();
  openSettings(!box.open);
});

// ===== Goals: their own page, reached from here (js/goals.js) =====
$('goals-go').addEventListener('click', () => { openSettings(false); goTo('goals'); });   // js/planner.js

// ===== Theme =====
const picks = document.querySelectorAll('[data-theme-pick]');
const boards = document.querySelectorAll('[data-board-pick]');
const showPick = () => {
  const { theme, board } = document.documentElement.dataset;
  for (const b of picks) b.setAttribute('aria-pressed', b.dataset.themePick === theme);
  $('board-picks').hidden = theme !== 'blueprint';   // blue or black board: only for blueprint
  for (const b of boards) b.setAttribute('aria-pressed', b.dataset.boardPick === board);
};
for (const b of picks) b.addEventListener('click', () => { setTheme(b.dataset.themePick); showPick(); });
for (const b of boards) b.addEventListener('click', () => { setBoard(b.dataset.boardPick); showPick(); });
addEventListener('storage', showPick);   // picked in another tab
showPick();

// ===== The pointers (js/idea-board.js): hidden on a computer until you tick this =====
$('pointer-buttons').checked = ideaBoard.buttonsOn();
$('pointer-buttons').addEventListener('change', (event) => ideaBoard.showButtons(event.target.checked));

// ===== Autosave (Chrome and Edge on a computer, and the Mac app) =====
// on: 'app', true (saving), false (Chrome paused it after a restart: one click goes on). No file yet: not called.
// Paused also puts a dot on the gear, so you see it without opening the box.
function autosaveLabel(on) {
  $('autosave').textContent = on === 'app' ? 'autosave: on (app)' : on ? 'autosave: on · pick another file' : 'autosave paused: click to go on';
  if (on === 'app') $('autosave-about').textContent = 'the app saves everything into iCloud Drive/po.wor/po.wor-autosave.json';
  $('settings-gear').classList.toggle('attention', on === false);
}
$('autosave-section').hidden = !canAutosave;
$('autosave').addEventListener('click', () => setUpAutosave((message) => { say(message); render(); loadAutosave(autosaveLabel); }));   // render: js/planner.js
loadAutosave(autosaveLabel);

// ===== The sync file (phones, and browsers that can't autosave) =====
$('sync-file-section').hidden = canAutosave;
$('sync').addEventListener('click', () => phoneSync((label, message) => {
  $('sync').textContent = label;
  if (message) say(message);
}));

// ===== Backup =====
$('export').addEventListener('click', exportAll);
$('import').addEventListener('click', () => importAll(say));

})();
