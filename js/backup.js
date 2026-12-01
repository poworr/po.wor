// backup.js: one backup file with everything, so your writing can move to another computer.
// Export saves every planner page and every writing in one file (it goes to Downloads).
// Import reads it back in. Nothing goes online. The planner and the write page both use this.
// Autosave (Chrome and Edge): pick a file on your computer once, and every change is saved
// into it. Clearing the browser's history can't delete that file.

// Ask the browser to keep this site's saved text, even when it cleans up space
navigator.storage?.persist?.();

// Every planner page and every writing:
// { kind: 'po.wor', planner: { "planner:2026-11-27": "• call mum", ... }, writings: [ { id, title, text }, ... ] }
function backupData() {
  const planner = {};
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith('planner:')) planner[name] = localStorage.getItem(name);
  }
  const writings = JSON.parse(localStorage.getItem('write')) || [];
  return JSON.stringify({ kind: 'po.wor', planner, writings }, null, 2);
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

// Add what's in a backup to this browser, and say what came in.
// Nothing is lost:
//   - a planner day you don't have comes in as it is; a day you have gets the lines it's missing added at the end
//   - writings you don't have are added at the end; if one was changed on both computers, you keep both
function merge(data) {
  // older files had the planner and the writings apart
  if (data.kind === 'planner') data = { kind: 'po.wor', planner: data.pages };
  if (data.kind === 'write') data = { kind: 'po.wor', writings: data.writings };
  if (data.kind !== 'po.wor') return 'that is not a po.wor backup file';

  try {
    let days = 0;
    for (const [name, text] of Object.entries(data.planner || {})) {
      const mine = localStorage.getItem(name) || '';
      const lines = mine.split('\n');
      const missing = text.split('\n').filter((line) => line.trim() && !lines.includes(line));
      if (!missing.length) continue;
      localStorage.setItem(name, mine ? mine + '\n' + missing.join('\n') : text);
      days++;
    }

    const writings = JSON.parse(localStorage.getItem('write')) || [];
    let added = 0;
    for (const w of data.writings || []) {
      if (writings.some((m) => m.title === w.title && m.text === w.text)) continue;   // already have it
      const taken = writings.some((m) => m.id === w.id);
      writings.push(taken ? { ...w, id: w.id + '-copy' } : w);
      added++;
    }
    localStorage.setItem('write', JSON.stringify(writings));
    autosave();

    return 'imported: ' + days + ' planner ' + (days === 1 ? 'page' : 'pages') + ', ' +
           added + (added === 1 ? ' writing' : ' writings');
  } catch (e) {
    return 'not saved: this browser blocked saving';   // like a private window
  }
}

// ===== Autosave to a file on your computer =====
// The browser remembers which file you picked (in IndexedDB, a small database in the browser).
// After the browser restarts it may ask once more: click autosave to say yes.
// Safari and Firefox can't write to a file you picked, so there the button doesn't show.

const canAutosave = 'showSaveFilePicker' in window;
let autosaveFile = null;   // the file, once you've picked it
let autosaveTimer;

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
  try {
    if (autosaveFile && await autosaveFile.queryPermission({ mode: 'readwrite' }) !== 'granted' &&
        await autosaveFile.requestPermission({ mode: 'readwrite' }) === 'granted') {
      await writeAutosave();
      return done('autosave is on: ' + autosaveFile.name);
    }
    const file = await showSaveFilePicker({
      suggestedName: 'po.wor-autosave.json',
      types: [{ description: 'po.wor backup', accept: { 'application/json': ['.json'] } }]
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
  if (!autosaveFile) return;
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(writeAutosave, 500);
}
async function writeAutosave() {
  try {
    if (await autosaveFile.queryPermission({ mode: 'readwrite' }) !== 'granted') return;
    const out = await autosaveFile.createWritable();
    await out.write(backupData());
    await out.close();
  } catch (e) {}
}

// On opening the page: find the file picked last time.
// done(on): on is true if it can save right away, false if it needs a click first.
async function loadAutosave(done) {
  if (!canAutosave) return;
  autosaveFile = await fileStore('readonly', (store) => store.get('autosave'));
  if (!autosaveFile) return;
  done(await autosaveFile.queryPermission({ mode: 'readwrite' }) === 'granted');
}
