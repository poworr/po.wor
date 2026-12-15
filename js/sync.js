// sync.js: the same planner and notes on your phone and your Mac.
// Everything meets in one private GitHub gist (a small file in your GitHub account).
// Before it leaves this device it's locked with your passphrase (AES-GCM, built into the browser),
// so GitHub only ever stores scrambled text. The newest page wins, the same as the autosave file (js/backup.js merge).
//   on opening the page, and coming back to it: fetch, bring in what's newer, send back the result
//   2 seconds after a change (js/backup.js autosave calls syncSoon): the same
// The token and the passphrase stay in this browser only (localStorage 'po.wor:sync').
// Set up in the notebook's settings box → auto sync (notebook.html #sync-box). The other sync row (js/backup.js phoneSync) goes through the autosave file by hand.

(() => {

const FILE = 'po.wor-sync.json';
const API = 'https://api.github.com/gists';
let busy = false;    // a sync is running
let again = false;   // something changed while it ran: sync once more after

const settings = () => { try { return JSON.parse(localStorage.getItem('po.wor:sync')) || null; } catch (e) { return null; } };
// No connection: Chrome says 'Failed to fetch', Safari (iPhone, the Mac app) 'Load failed', Firefox 'NetworkError…'
const offline = (e) => /Failed to fetch|Load failed|NetworkError/.test(e.message);
const headers = (token) => ({ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' });

// ===== Lock and unlock with the passphrase =====
// PBKDF2 turns the passphrase into a key (slowly, so guessing is slow too); AES-GCM locks the text with it.
// A new random salt and iv every time, so the same text never looks the same twice.
const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromB64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
async function keyFor(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(pass, salt), new TextEncoder().encode(text));
  return JSON.stringify({ kind: 'po.wor-sync', v: 1, salt: toB64(salt), iv: toB64(iv), data: toB64(data) });
}
async function unlock(text, pass) {
  const box = JSON.parse(text);
  const key = await keyFor(pass, fromB64(box.salt));
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.data));
  return new TextDecoder().decode(data);
}
window.passLock = { lock, unlock };   // the AI keys use the same lock (js/cloud-ai.js)

// ===== The gist =====
async function ask(url, token, options = {}) {
  const response = await fetch(url, { ...options, cache: 'no-store', headers: { ...headers(token), ...options.headers } });
  if (response.status === 401) throw new Error('the token was refused');
  if (!response.ok) throw new Error('GitHub said ' + response.status);
  return response.json();
}
// The text in the gist ('' if there's none yet). A big file comes cut short in the answer: then read it whole.
async function readGist(s) {
  const gist = await ask(API + '/' + s.gist, s.token);
  const file = gist.files[FILE];
  if (!file) return '';
  if (!file.truncated) return file.content;
  return (await fetch(file.raw_url, { cache: 'no-store' })).text();
}
const writeGist = async (s, text) =>
  ask(API + '/' + s.gist, s.token, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: text } } }) });

// The gist from last time on another device, or a new one
async function findGist(token) {
  const gists = await ask(API + '?per_page=100', token);
  const found = gists.find((g) => g.files[FILE]);
  if (found) return found.id;
  const made = await ask(API, token, { method: 'POST', body: JSON.stringify({
    description: 'po.wor sync (locked with your passphrase)', public: false, files: { [FILE]: { content: '{}' } } }) });
  return made.id;
}

// ===== Sync: fetch, bring in what's newer, send back the result =====
async function sync() {
  const s = settings();
  if (!s) return;
  if (busy) { again = true; return; }
  busy = true;
  showStatus('syncing…');
  try {
    const before = backupData();
    const text = await readGist(s);
    if (text && text !== '{}') {
      let plain;
      try { plain = await unlock(text, s.pass); }
      catch (e) { throw new Error('wrong passphrase: it must be the same on every device'); }
      merge(JSON.parse(plain));   // js/backup.js: the newest of each page wins
    }
    if (backupData() !== before) redraw();
    await writeGist(s, await lock(backupData(), s.pass));
    localStorage.setItem('po.wor:sync-time', Date.now());
    localStorage.removeItem('po.wor:sync-error');
  } catch (e) {
    localStorage.setItem('po.wor:sync-error', offline(e) ? 'offline: it syncs when you are back online' : e.message);
  }
  busy = false;
  showStatus();
  if (again) { again = false; sync(); }
}

// After a change (js/backup.js autosave): wait 2 seconds for more typing
let soon;
window.syncSoon = () => {
  if (!settings()) return;
  clearTimeout(soon);
  soon = setTimeout(sync, 2000);
};

// Show what came in, but never while you're typing a line (that waits until you stop)
function redraw() {
  if (typeof busyHands === 'function' && busyHands()) return;   // writing or moving a piece: it draws when you're done (js/board.js)
  const typing = document.activeElement && document.activeElement.matches('textarea, input');
  if (!typing && typeof render === 'function') render();   // js/planner.js
}

// ===== settings (⌥,) → auto sync: "sync: on · 2 min ago", and the box to set it up =====
function ago(time) {
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return minutes + ' min ago';
  const hours = Math.round(minutes / 60);
  return hours < 24 ? hours + ' h ago' : Math.round(hours / 24) + ' d ago';
}
function showStatus(now) {
  const button = document.getElementById('cloud-sync');
  if (!button) return;
  const error = localStorage.getItem('po.wor:sync-error');
  const time = Number(localStorage.getItem('po.wor:sync-time'));
  button.textContent = !settings() ? 'auto sync: set up' : now ? 'auto sync: ' + now
    : error ? 'auto sync: problem' : 'auto sync: on · ' + (time ? ago(time) : 'not yet');
  const line = document.getElementById('sync-status');
  if (line) line.textContent = !settings() ? '' : error || (time ? 'last synced ' + ago(time) : '');
}

function openBox() {
  const box = document.getElementById('sync-box');
  const on = Boolean(settings());
  box.querySelector('#sync-setup').hidden = on;
  box.querySelector('#sync-on').hidden = !on;
  box.querySelector('#sync-message').textContent = '';
  showStatus();
  box.showModal();
}

if (document.getElementById('sync-box')) {   // the buttons live in the notebook's settings box; other pages (study) only sync
  document.getElementById('cloud-sync').addEventListener('click', openBox);
  document.getElementById('sync-close').addEventListener('click', () => document.getElementById('sync-box').close());
  document.getElementById('sync-now').addEventListener('click', () => sync());
  document.getElementById('sync-off').addEventListener('click', () => {
    localStorage.removeItem('po.wor:sync');
    localStorage.removeItem('po.wor:sync-time');
    localStorage.removeItem('po.wor:sync-error');
    showStatus();
    document.getElementById('sync-box').close();
  });
  document.getElementById('sync-start').addEventListener('click', async () => {
    const token = document.getElementById('sync-token').value.trim();
    const pass = document.getElementById('sync-pass').value;
    const message = document.getElementById('sync-message');
    if (!token || pass.length < 8) { message.textContent = 'paste the token, and pick a passphrase of 8 or more letters'; return; }
    message.textContent = 'connecting…';
    try {
      const gist = await findGist(token);
      localStorage.setItem('po.wor:sync', JSON.stringify({ token, gist, pass }));
      document.getElementById('sync-token').value = '';
      document.getElementById('sync-pass').value = '';
      await sync();
      const error = localStorage.getItem('po.wor:sync-error');
      if (error) { localStorage.removeItem('po.wor:sync'); message.textContent = error; showStatus(); return; }
      document.getElementById('sync-box').close();
    } catch (e) {
      message.textContent = offline(e) ? 'no internet right now: check your Wi-Fi, then press start syncing again' : e.message;
    }
  });
}

// Fetch when the page opens, and when you come back to it
addEventListener('focus', () => sync());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(showStatus, 60000);   // "2 min ago" keeps up
showStatus();
sync();

})();
