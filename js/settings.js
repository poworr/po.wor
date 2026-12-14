// settings.js: settings.html. The theme (js/theme.js), and what used to be in the notebook's ⋯ menu:
// autosave and export / import (js/backup.js), auto sync (js/sync.js runs its own button and box),
// the sync file on a phone (js/backup.js phoneSync) and the Ollama model (js/ai.js runs its own row).
// The notebook still does the saving: it writes the autosave file after every change. Here you only turn things on.

(() => {

const $ = (id) => document.getElementById(id);
const say = (text) => { $('settings-message').textContent = text; };

// ===== Theme =====
const picks = document.querySelectorAll('[data-theme-pick]');
const showPick = () => {
  for (const b of picks) b.setAttribute('aria-pressed', b.dataset.themePick === document.documentElement.dataset.theme);
};
for (const b of picks) b.addEventListener('click', () => { setTheme(b.dataset.themePick); showPick(); });
addEventListener('storage', showPick);   // picked in another tab
showPick();

// ===== Autosave (Chrome and Edge on a computer, and the Mac app) =====
function autosaveLabel(on) {
  $('autosave').textContent = on === 'app' ? 'autosave: on (app)' : on ? 'autosave: on · pick another file' : 'autosave: click to turn on';
  if (on === 'app') $('autosave-about').textContent = 'the app saves everything into iCloud Drive/po.wor/po.wor-autosave.json';
}
$('autosave-section').hidden = !canAutosave;
$('autosave').addEventListener('click', () => setUpAutosave((message) => { say(message); autosaveLabel(inApp ? 'app' : !!autosaveFile); }));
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
