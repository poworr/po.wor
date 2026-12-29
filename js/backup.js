// backup.js: one backup file with everything, so your writing can move to another computer.
// Export saves every planner page, every writing and your cards in one file (it goes to Downloads).
// Import reads it back in. The planner and note pages use this.
// Auto sync (js/sync.js, only if you set it up) sends a locked copy to your private GitHub gist.
// Autosave (Chrome and Edge): pick a file on your computer once, and every change is saved
// into it. Clearing the browser's history can't delete that file.
// In the Mac app (app/powor.py) it's always on: Python reads and writes the file in iCloud Drive.

// Ask the browser to keep this site's saved text, even when it cleans up space
navigator.storage?.persist?.();

// ===== When each page last changed =====
// So two places (this browser, another computer, the Mac app) can share one file:
// when they disagree, the newest page wins. A page that was emptied keeps its time too,
// so deleting it reaches the other side instead of it coming back.
//   { "planner:2026-11-27": 1764225900000, "write:mx44g8bx": 1764225960000, ... }   (milliseconds)
function stamps() {
  try { return JSON.parse(localStorage.getItem('po.wor:changed')) || {}; }
  catch (e) { return {}; }
}
function stamp(name, time = Date.now()) {
  const all = stamps();
  all[name] = time;
  localStorage.setItem('po.wor:changed', JSON.stringify(all));
}

// The habit tracker is gone: its saved habits are erased here, once on every device
// (an old backup, the sync file or the gist can't bring them back either: merge skips them)
if (localStorage.getItem('habit') !== null || 'habit' in stamps()) {
  localStorage.removeItem('habit');
  const all = stamps();
  delete all.habit;
  localStorage.setItem('po.wor:changed', JSON.stringify(all));
}

// Every planner page, every writing, the cards, and when each changed:
// { kind: 'po.wor', planner: { "planner:2026-11-27": "• call mum", ... }, writings: [ { id, title, text }, ... ],
//   cards: {...}, answers: {...}, changed: { "planner:2026-11-27": 1764225900000, "cards": ..., ... } }
function backupData() {
  const planner = {};
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith('planner:')) planner[name] = localStorage.getItem(name);
  }
  const writings = JSON.parse(localStorage.getItem('write')) || [];
  const cards = JSON.parse(localStorage.getItem('cards')) || null;   // the old study page (removed 25 Dec 2026): still carried, so nothing is lost
  const answers = JSON.parse(localStorage.getItem('japanese-answers')) || null;   // the old study page, the same
  return JSON.stringify({ kind: 'po.wor', planner, writings, cards, answers, changed: stamps() }, null, 2);
}

function exportAll() {
  const file = new Blob([backupData()], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'po.wor-backup-' + new Date().toLocaleDateString('en-CA') + '.json';   // en-CA writes 2026-11-28
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);   // let the download start, then free the file
}

// Ask for a backup file, add what's in it, then done(message) says what happened.
function importAll(done) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.addEventListener('change', async () => {
    let data;
    try { data = JSON.parse(await input.files[0].text()); }
    catch (e) { return done('could not read that file'); }
    done(merge(data));
  });
  input.click();
}

// Bring what's in a backup into this browser, and say what came in.
// A page with a time on both sides: the newest one wins (and an emptied page goes away).
// A page without a time (files from before 1 Dec 2026, or pages not changed since): nothing is lost:
//   - a planner day you don't have comes in as it is; a day you have gets the lines it's missing added at the end
//   - writings you don't have are added at the end; if one was changed on both computers, you keep both
// The habits are gone: an old file's habits are skipped.
function merge(data) {
  // older files had the planner and the writings apart
  if (data.kind === 'planner') data = { kind: 'po.wor', planner: data.pages };
  if (data.kind === 'write') data = { kind: 'po.wor', writings: data.writings };
  if (data.kind !== 'po.wor') return 'that is not a Notebook backup file';

  try {
    const theirTimes = data.changed || {};
    const myTimes = stamps();
    const newer = (name) => (theirTimes[name] || 0) > (myTimes[name] || 0);   // is their page newer than mine?

    let days = 0;
    const dayNames = new Set([...Object.keys(data.planner || {}), ...Object.keys(theirTimes).filter((n) => n.startsWith('planner:'))]);
    for (const name of dayNames) {
      if (name === 'planner:todo') continue;   // the todo list is gone (js/planner.js): an old file can't bring it back
      const text = (data.planner || {})[name];
      if (theirTimes[name]) {   // their page has a time: take it if it's newer
        if (!newer(name)) continue;
        if (text) localStorage.setItem(name, text);
        else localStorage.removeItem(name);   // emptied there
        stamp(name, theirTimes[name]);
        days++;
        continue;
      }
      if (!text) continue;
      const mine = localStorage.getItem(name) || '';
      const lines = mine.split('\n');
      const missing = text.split('\n').filter((line) => line.trim() && !lines.includes(line));
      if (!missing.length) continue;
      localStorage.setItem(name, mine ? mine + '\n' + missing.join('\n') : text);
      days++;
    }

    let writings = JSON.parse(localStorage.getItem('write')) || [];
    let added = 0;
    const theirWritings = data.writings || [];
    // writings with a time: the newest wins, and one that went away there goes away here
    for (const name of Object.keys(theirTimes).filter((n) => n.startsWith('write:') && newer(n))) {
      const id = name.slice('write:'.length);
      const theirs = theirWritings.find((w) => w.id === id);
      const at = writings.findIndex((w) => w.id === id);
      if (theirs && at >= 0) writings[at] = theirs;
      else if (theirs) writings.push(theirs);
      else if (at >= 0) writings.splice(at, 1);
      else continue;
      stamp(name, theirTimes[name]);
      added++;
    }
    for (const w of theirWritings) {
      if (theirTimes['write:' + w.id]) continue;   // done above
      if (writings.some((m) => m.title === w.title && m.text === w.text)) continue;   // already have it
      const taken = writings.some((m) => m.id === w.id);
      writings.push(taken ? { ...w, id: w.id + '-copy' } : w);
      added++;
    }
    localStorage.setItem('write', JSON.stringify(writings));

    // the cards and the japanese answers (the old study page): one piece each, the newest wins
    let cards = false;
    for (const [part, name] of [['cards', 'cards'], ['answers', 'japanese-answers']]) {
      if (data[part] && (newer(name) || (!theirTimes[name] && !localStorage.getItem(name)))) {
        localStorage.setItem(name, JSON.stringify(data[part]));
        if (theirTimes[name]) stamp(name, theirTimes[name]);
        cards = true;
      }
    }
    if (days || added || cards) autosave();   // something came in: the file gets it too

    return 'imported: ' + days + ' planner ' + (days === 1 ? 'page' : 'pages') + ', ' +
           added + (added === 1 ? ' writing' : ' writings') + (cards ? ', study' : '');
  } catch (e) {
    return 'not saved: this browser blocked saving';   // like a private window
  }
}

// ===== Autosave to a file on your computer =====
// The browser remembers which file you picked (in IndexedDB, a small database in the browser).
// After the browser restarts it may ask once more: click autosave to say yes.
// Safari and Firefox can't write to a file you picked, so there the button doesn't show.

const inApp = navigator.userAgent.includes('po.wor-app');   // app/powor.py says so
const canAutosave = inApp || 'showSaveFilePicker' in window;
let autosaveFile = null;   // the file, once you've picked it
let autosaveTimer;

// In the app: wait until Python is ready to answer (window.pywebview.api.load / save)
function appReady() {
  return new Promise((ok) => {
    if (window.pywebview?.api?.save) ok();
    else window.addEventListener('pywebviewready', ok, { once: true });
  });
}

// IndexedDB keeps the file between visits (localStorage can only keep text)
function fileStore(mode, use) {
  return new Promise((done) => {
    const open = indexedDB.open('po.wor', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => done(null);
    open.onsuccess = () => {
      let ask;
      try { ask = use(open.result.transaction('files', mode).objectStore('files')); }
      catch (e) { return done(null); }   // like a file the browser can't keep
      ask.onsuccess = () => done(ask.result);
      ask.onerror = () => done(null);
    };
  });
}

// Pick the file. After a restart, a click turns it back on;
// while it's on, a click picks a different file.
// done(message) says what happened.
async function setUpAutosave(done) {
  if (inApp) return done('the app saves everything into iCloud Drive/po.wor/po.wor-autosave.json');
  try {
    if (autosaveFile && await autosaveFile.queryPermission({ mode: 'readwrite' }) !== 'granted' &&
        await autosaveFile.requestPermission({ mode: 'readwrite' }) === 'granted') {
      await writeAutosave();
      return done('autosave is on: ' + autosaveFile.name);
    }
    const file = await showSaveFilePicker({
      suggestedName: 'po.wor-autosave.json',
      types: [{ description: 'Notebook backup', accept: { 'application/json': ['.json'] } }]
    });
    // An old autosave file? Bring in what's in it first, so it's never written over with less
    let message = '';
    try {
      const text = await (await file.getFile()).text();
      if (text.trim()) message = merge(JSON.parse(text)) + ', ';
    } catch (e) {}
    autosaveFile = file;
    await fileStore('readwrite', (store) => store.put(file, 'autosave'));
    await writeAutosave();
    done(message + 'autosave is on: ' + file.name);
  } catch (e) {
    if (e.name !== 'AbortError') done('autosave could not use that file');   // AbortError: you closed the picker
  }
}

// Every change: wait half a second for more typing, then save the whole file
function autosave() {
  window.syncSoon?.();   // js/sync.js (auto sync, if you set it up): send it to your other devices too
  if (!autosaveFile && !inApp) return;
  localStorage.setItem('po.wor:unsaved', Date.now() + '-' + Math.random());   // until the file has it
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(writeAutosave, 500);
}
// It reads the file first and brings in what's newer, so it never writes over
// what the app (or another computer) saved in the meantime.
async function writeAutosave() {
  const unsaved = localStorage.getItem('po.wor:unsaved');
  const saved = () => { if (localStorage.getItem('po.wor:unsaved') === unsaved) localStorage.removeItem('po.wor:unsaved'); };   // not when you wrote on meanwhile
  try {
    await readAutosave();
    if (inApp) { await window.pywebview.api.save(backupData()); return saved(); }
    if (await autosaveFile.queryPermission({ mode: 'readwrite' }) !== 'granted') return;
    const out = await autosaveFile.createWritable();
    await out.write(backupData());
    await out.close();
    saved();
  } catch (e) {}
}
// You changed something and left that page within the half second: the next page writes it
function finishSaving() {
  if ((autosaveFile || inApp) && localStorage.getItem('po.wor:unsaved')) return writeAutosave();
}

// Bring in what's newer in the autosave file: the Mac app or another computer may have changed it.
// true if anything here changed (then the page redraws).
async function readAutosave() {
  try {
    let text;
    if (inApp) {
      await appReady();
      text = await window.pywebview.api.load();
    } else {
      if (!autosaveFile || await autosaveFile.queryPermission({ mode: 'readwrite' }) !== 'granted') return false;
      text = await (await autosaveFile.getFile()).text();
    }
    if (!text.trim()) return false;
    const before = backupData();
    merge(JSON.parse(text));   // the newest of each page wins (see merge)
    return backupData() !== before;
  } catch (e) {
    return false;
  }
}

// On opening the page: find the file picked last time.
// done(on): on is true if it can save right away, false if it needs a click first, 'app' in the app.
async function loadAutosave(done) {
  if (inApp) { await appReady(); return done('app'); }
  if (!canAutosave) return;
  autosaveFile = await fileStore('readonly', (store) => store.get('autosave'));
  if (!autosaveFile) return;
  done(await autosaveFile.queryPermission({ mode: 'readwrite' }) === 'granted');
}

// ===== Sync on the phone, through the Mac's autosave file =====
// A phone can't keep a file open the way Chrome on the Mac does, so on the phone settings → sync file asks for it each time:
// pick iCloud Drive/po.wor/po.wor-autosave.json, and what's newer in it comes in (merge, the newest wins).
// If the phone has something newer, the share sheet saves it back: Save to Files → po.wor → Replace.
// The Mac app and Chrome's autosave read the file again when you come back to notebook.
// done(label, message): label goes on the button, message (if any) shows on the page.
let saveBackAs = '';   // the file's name, while the phone still has to save it back

// FileReader works on every iPhone (file.text() is newer)
const readText = (file) => new Promise((ok, bad) => {
  const reader = new FileReader();
  reader.onload = () => ok(reader.result);
  reader.onerror = () => bad(reader.error);
  reader.readAsText(file);
});
const clock = () => new Date().toTimeString().slice(0, 5);   // 14:31

async function saveBack(done) {
  const file = new File([backupData()], saveBackAs, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else {   // no share sheet (a computer without Chrome): download it instead
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = saveBackAs;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
    saveBackAs = '';
    done('synced ' + clock());
  } catch (e) {
    // NotAllowedError: iOS wants a fresh tap before the share sheet. AbortError: you closed it.
    done('tap to save ⇪', e.name === 'AbortError' ? 'not saved yet: tap sync to save it' : '');
  }
}

function phoneSync(done) {
  if (saveBackAs) return saveBack(done);
  // the picker stays in the page: on a real iPhone a loose one can lose the "picked" event
  let input = document.getElementById('sync-pick');
  if (!input) {
    input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.id = 'sync-pick';
    input.hidden = true;
    document.body.append(input);
  }
  input.value = '';
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return done('sync file');
    let data;
    try { data = JSON.parse(await readText(file)); }
    catch (e) { return done('sync file', 'could not read that file'); }
    const message = merge(data);
    if (!message.startsWith('imported')) return done('sync file', message);
    // after the merge, a page newer here than in the file is one only the phone has: save it back
    const theirs = data.changed || {};
    const mine = stamps();
    if (!Object.keys(mine).some((name) => mine[name] > (theirs[name] || 0))) return done('synced ' + clock(), message);
    saveBackAs = file.name;
    await saveBack(done);
  };
  input.click();
}
