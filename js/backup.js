// backup.js: one backup file with everything, so your writing can move to another computer.
// Export saves every planner page, every writing and your habits in one file (it goes to Downloads).
// Import reads it back in. Nothing goes online. The planner, habit and note pages all use this.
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

// Every planner page, every writing, the habits, and when each changed:
// { kind: 'po.wor', planner: { "planner:2026-11-27": "• call mum", ... }, writings: [ { id, title, text }, ... ],
//   habit: { habits: [...], marks: {...} }, changed: { "planner:2026-11-27": 1764225900000, "habit": ..., ... } }
// ===== The gym (gym/) =====
// gym.pending.v1 is the workout log: a list of changes (a set added, changed or deleted, a day's plan,
// a preset). Two devices' lists are joined, so a set logged on the phone and one on the Mac both stay.
// The other keys are settings: the newest wins, like a planner page.
const GYM_KEYS = ['gym.pending.v1', 'gym.stretch.v1', 'gym.gen.v1', 'gym.gym', 'gym.rest', 'gym.alert'];
function mergeGymLog(mine, theirs) {
  const sets = new Map(), gone = new Set(), plans = new Map(), presets = new Map();
  const newer = (a, b) => !a || (b.at || 0) >= (a.at || 0);   // changes from before times were kept count as oldest
  for (const c of [...mine, ...theirs]) {
    if (c.op === 'del') gone.add(c.id);
    else if (c.op === 'set') { const had = sets.get(c.set.id); if (!had || (c.set.u || c.set.t) >= (had.u || had.t)) sets.set(c.set.id, c.set); }
    else if (c.op === 'plan' && newer(plans.get(c.date), c)) plans.set(c.date, c);
    else if (c.op === 'preset' && newer(presets.get(c.type), c)) presets.set(c.type, c);
  }
  return [...presets.values(), ...plans.values(),
    ...[...sets.values()].filter((x) => !gone.has(x.id)).map((set) => ({ op: 'set', set })),
    ...[...gone].map((id) => ({ op: 'del', id }))];   // a deleted set stays deleted on every device
}

function backupData() {
  const planner = {};
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith('planner:')) planner[name] = localStorage.getItem(name);
  }
  const writings = JSON.parse(localStorage.getItem('write')) || [];
  const habit = JSON.parse(localStorage.getItem('habit')) || null;   // js/habit.js
  const cards = JSON.parse(localStorage.getItem('cards')) || null;   // js/note.js: how well you know each card
  const gym = {};   // gym/: the workout log and the gym settings, as the gym app saved them
  for (const name of GYM_KEYS) { const v = localStorage.getItem(name); if (v !== null) gym[name] = v; }
  return JSON.stringify({ kind: 'po.wor', planner, writings, habit, cards, gym, changed: stamps() }, null, 2);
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
// The habits are one piece: the newest wins. Without a time, they only come in if you have none yet.
function merge(data) {
  // older files had the planner and the writings apart
  if (data.kind === 'planner') data = { kind: 'po.wor', planner: data.pages };
  if (data.kind === 'write') data = { kind: 'po.wor', writings: data.writings };
  if (data.kind !== 'po.wor') return 'that is not a po.wor backup file';

  try {
    const theirTimes = data.changed || {};
    const myTimes = stamps();
    const newer = (name) => (theirTimes[name] || 0) > (myTimes[name] || 0);   // is their page newer than mine?

    let days = 0;
    const dayNames = new Set([...Object.keys(data.planner || {}), ...Object.keys(theirTimes).filter((n) => n.startsWith('planner:'))]);
    for (const name of dayNames) {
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

    let habits = false;
    if (data.habit && (newer('habit') || (!theirTimes.habit && !localStorage.getItem('habit')))) {
      localStorage.setItem('habit', JSON.stringify(data.habit));
      if (theirTimes.habit) stamp('habit', theirTimes.habit);
      habits = true;
    }
    // the cards (js/note.js) the same way
    let cards = false;
    if (data.cards && (newer('cards') || (!theirTimes.cards && !localStorage.getItem('cards')))) {
      localStorage.setItem('cards', JSON.stringify(data.cards));
      if (theirTimes.cards) stamp('cards', theirTimes.cards);
      cards = true;
    }
    // the gym: the log is joined, each setting the newest wins
    let gym = false;
    for (const [name, text] of Object.entries(data.gym || {})) {
      if (!GYM_KEYS.includes(name)) continue;
      const mine = localStorage.getItem(name);
      if (name === 'gym.pending.v1') {
        const joined = JSON.stringify(mergeGymLog(JSON.parse(mine || '[]'), JSON.parse(text || '[]')));
        if (joined !== JSON.stringify(mergeGymLog(JSON.parse(mine || '[]'), []))) { localStorage.setItem(name, joined); gym = true; }
      } else if (text !== mine && (newer('gym:' + name) || (!theirTimes['gym:' + name] && mine === null))) {
        localStorage.setItem(name, text);
        if (theirTimes['gym:' + name]) stamp('gym:' + name, theirTimes['gym:' + name]);
        gym = true;
      }
    }
    if (days || added || habits || cards || gym) autosave();   // something came in: the file gets it too

    return 'imported: ' + days + ' planner ' + (days === 1 ? 'page' : 'pages') + ', ' +
           added + (added === 1 ? ' writing' : ' writings') + (habits ? ', habits' : '') + (cards ? ', cards' : '') + (gym ? ', gym' : '');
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
  if (!autosaveFile && !inApp) return;
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(writeAutosave, 500);
}
// It reads the file first and brings in what's newer, so it never writes over
// what the app (or another computer) saved in the meantime.
async function writeAutosave() {
  try {
    await readAutosave();
    if (inApp) return await window.pywebview.api.save(backupData());
    if (await autosaveFile.queryPermission({ mode: 'readwrite' }) !== 'granted') return;
    const out = await autosaveFile.createWritable();
    await out.write(backupData());
    await out.close();
  } catch (e) {}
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
