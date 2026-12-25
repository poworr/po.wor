// Sync between your devices through one JSON file in iCloud Drive (po.wor/gym.json), apart from the
// planner. Each device keeps working in localStorage; the file is where they meet. The workout log
// from both sides is joined, each setting takes the newest.
(function () {
const KEYS = ['gym.pending.v1', 'gym.stretch.v1', 'gym.stretch.mine.v1', 'gym.gen.v1', 'gym.gym', 'gym.rest', 'gym.alert', 'gym.days.v1', 'gym.trainer.v1', 'gym.stretch.done.v1'];
const DONE = 'gym.stretch.done.v1'; // stretches done: each day has those of both devices
const DAYS = 'gym.days.v1'; // active / rest ticks: each day keeps its newest
const LOG = 'gym.pending.v1', STAMPS = 'gym.sync.stamps'; // STAMPS: when each key last changed here

// the workout log from two devices: every set once (the newest edit wins), a deleted set stays deleted,
// the newest plan per day and the newest preset list win. Sorted, so both devices get the same text.
function mergeLog(mine, theirs) {
  const sets = new Map(), gone = new Map(), plans = new Map(), presets = new Map();
  const newer = (a, b) => !a || (b.at || 0) > (a.at || 0) || ((b.at || 0) === (a.at || 0) && JSON.stringify(b) > JSON.stringify(a));
  for (const c of [...mine, ...theirs]) {
    if (c.op === 'del') gone.set(c.id, c);
    else if (c.op === 'set') { const had = sets.get(c.set.id); if (!had || (c.set.u || c.set.t) > (had.u || had.t)) sets.set(c.set.id, c.set); }
    else if (c.op === 'plan' && newer(plans.get(c.date), c)) plans.set(c.date, c);
    else if (c.op === 'preset' && newer(presets.get(c.type), c)) presets.set(c.type, c);
  }
  const by = f => (a, b) => (f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : 0);
  return [...[...presets.values()].sort(by(c => c.type)), ...[...plans.values()].sort(by(c => c.date)),
    ...[...sets.values()].filter(s => !gone.has(s.id)).sort(by(s => String(s.t).padStart(15, '0') + s.id)).map(set => ({ op: 'set', set })),
    ...[...gone.values()].sort(by(c => c.id))];
}

function mergeDays(a, b) { // the active / rest ticks of two devices: each day keeps its newest
  const out = { ...a };
  for (const [d, m] of Object.entries(b)) if (!out[d] || (m.t || 0) > (out[d].t || 0)) out[d] = m;
  return Object.fromEntries(Object.entries(out).sort(([x], [y]) => (x < y ? -1 : 1)));
}
// two saved states {data: {key: text}, stamps: {key: when it changed}}: the log is joined, each setting the newest
function mergeState(a, b) {
  const data = {}, stamps = {};
  for (const k of KEYS) {
    const ha = a.data[k] != null, hb = b.data[k] != null; if (!ha && !hb) continue;
    if (k === LOG) {
      const p = t => { try { return JSON.parse(t) || []; } catch { return []; } };
      data[k] = JSON.stringify(mergeLog(ha ? p(a.data[k]) : [], hb ? p(b.data[k]) : []));
      stamps[k] = Math.max(a.stamps[k] || 0, b.stamps[k] || 0);
      continue;
    }
    if (k === DAYS) {
      const p = t => { try { return JSON.parse(t) || {}; } catch { return {}; } };
      data[k] = JSON.stringify(mergeDays(ha ? p(a.data[k]) : {}, hb ? p(b.data[k]) : {}));
      stamps[k] = Math.max(a.stamps[k] || 0, b.stamps[k] || 0);
      continue;
    }
    if (k === DONE) { // shortcut: a tick taken back on one device returns from the other, until ticks carry a time
      const p = t => { try { return JSON.parse(t) || {}; } catch { return {}; } }, x = ha ? p(a.data[k]) : {}, y = hb ? p(b.data[k]) : {};
      data[k] = JSON.stringify(Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].sort().map(d => [d, [...new Set([...(x[d] || []), ...(y[d] || [])])].sort()])));
      stamps[k] = Math.max(a.stamps[k] || 0, b.stamps[k] || 0);
      continue;
    }
    const from = !hb ? a : !ha ? b : (b.stamps[k] || 0) > (a.stamps[k] || 0) ? b : a;
    data[k] = from.data[k]; stamps[k] = from.stamps[k] || 0;
  }
  return { data, stamps };
}

// Keeps the gym file in iCloud Drive (po.wor/gym.json) joined with this device. file = {read, write}:
// on a Mac in Chrome it is the file you picked once, and this runs by itself after every change and
// every few seconds; on the phone there is no file access, so Save / Load go through the share sheet
// and the Files app (exportText / importText).
function parseState(t) {
  let j; try { j = JSON.parse(t); } catch { return null; }
  if (!j || typeof j !== 'object') return null;
  return j.data ? { data: j.data, stamps: j.stamps || {} } : { data: j.gym || {}, stamps: {} }; // also a po.wor planner backup with a gym part
}
// label: the name in the status ('iCloud', 'GitHub'); delay: how long after a change it is sent
function createFileSync({ storage, now = Date.now, onPulled = () => {}, onStatus = () => {}, label = 'iCloud', delay = 800 }) {
  const get = k => storage.getItem(k);
  const stamps = () => { try { return JSON.parse(get(STAMPS)) || {}; } catch { return {}; } };
  const local = () => { const data = {}; for (const k of KEYS) { const v = get(k); if (v != null) data[k] = v; } return { data, stamps: stamps() }; };
  const EMPTY = { data: {}, stamps: {} };
  const text = st => JSON.stringify({ kind: 'gym', v: 1, ...st }, null, 1);
  let file = null, status = { ok: true, msg: '', at: 0 }, busy = null, again = false, timer = null;
  const say = (ok, msg) => { status = { ok, msg, at: ok && msg ? now() : status.at }; onStatus(status); }; // at: the last good sync
  // bring theirs in: the log is joined, each setting the newest. true if anything here changed
  function take(theirs) {
    const mine = local(), merged = mergeState(mine, theirs);
    let pulled = false;
    for (const k of KEYS) if (merged.data[k] != null && merged.data[k] !== mine.data[k]) { storage.setItem(k, merged.data[k]); pulled = true; }
    storage.setItem(STAMPS, JSON.stringify({ ...mine.stamps, ...merged.stamps }));
    return pulled;
  }
  async function syncOnce() {
    const t = await file.read(), theirs = (t && t.trim() && parseState(t)) || EMPTY;
    const pulled = take(theirs), out = text(mergeState(local(), EMPTY));
    if (out !== text(mergeState(theirs, EMPTY)) || !t || !t.trim()) await file.write(out);
    if (pulled) onPulled();
    say(true, label + ' ✓ ' + new Date(now()).toTimeString().slice(0, 5));
  }
  // one at a time; a change during a sync syncs again right after
  function sync() {
    if (!file) return Promise.resolve();
    if (busy) { again = true; return busy; }
    busy = (async () => {
      let tries = 0;
      do {
        again = false;
        try { await syncOnce(); }
        catch (e) { // e.retry: the other device wrote in between: read again; e.say: what went wrong, in words
          if (e.retry && ++tries < 3) { again = true; continue; }
          say(false, e.say || (e.name === 'NotAllowedError' ? 'tap to turn iCloud back on' : `could not reach the ${label} file`));
        }
      } while (again);
      busy = null;
    })();
    return busy;
  }
  // a gym key was saved on this device: note when, and save to the file shortly
  function changed(k) {
    if (!KEYS.includes(k)) return;
    const s = stamps(); s[k] = now(); storage.setItem(STAMPS, JSON.stringify(s));
    clearTimeout(timer); timer = setTimeout(sync, delay);
  }
  function exportText() { return text(mergeState(local(), EMPTY)); }
  function importText(t) { const r = loadText(t); return r.msg; }
  // the phone's Sync: bring the file in; needSave if this device has something the file doesn't
  function loadText(t) {
    const theirs = parseState(t); if (!theirs) return { ok: false, msg: 'could not read that file' };
    const pulled = take(theirs); if (pulled) onPulled();
    const needSave = exportText() !== text(mergeState(theirs, EMPTY));
    return { ok: true, pulled, needSave, msg: pulled ? 'updated from the file' : 'already up to date' };
  }
  return { sync, changed, exportText, importText, loadText, setFile(f) { file = f; if (!f) say(true, ''); }, hasFile: () => !!file, status: () => status };
}

// The gym's file in a private GitHub gist, as {read, write} for createFileSync: the same way as .life's auto sync
// (js/sync.js): a token that may only touch gists, and a passphrase that locks the text before it leaves this
// device (AES-GCM, built into the browser), so GitHub only stores scrambled text. The gist is found by its file
// name (po.wor-gym.json), or made the first time, so no name has to be typed anywhere.
const GIST_FILE = 'po.wor-gym.json', GISTS = 'https://api.github.com/gists';
const b64 = bytes => { const b = new Uint8Array(bytes); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function keyFor(pass, salt) { // PBKDF2 makes a key of the passphrase (slowly, so guessing is slow too)
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(pass, salt), new TextEncoder().encode(text));
  return JSON.stringify({ kind: 'po.wor-gym', v: 1, salt: b64(salt), iv: b64(iv), data: b64(data) });
}
async function unlock(text, pass) {
  const box = JSON.parse(text);
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await keyFor(pass, unb64(box.salt)), unb64(box.data));
  return new TextDecoder().decode(data);
}
// gist: the id from last time, if any. onGist(id): keep it for next time.
function gistFile({ token, pass, gist = '', onGist = () => {}, fetch = globalThis.fetch }) {
  const oops = (say, retry) => Object.assign(new Error(say), { say, retry });
  async function call(url, o = {}) {
    let r; try { r = await fetch(url, { ...o, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }); }
    catch { throw oops('GitHub: offline · saved here'); }
    if (r.status === 401) throw oops('GitHub: token refused (expired?)');
    if (r.status === 403 || r.status === 404) throw oops('GitHub: the token needs the gist box ticked');
    if (!r.ok) throw oops(`GitHub: error ${r.status}`);
    return r.json();
  }
  async function find() { // the gym gist from another device, or a new one
    if (gist) return gist;
    const found = (await call(GISTS + '?per_page=100')).find(g => g.files && g.files[GIST_FILE]);
    gist = found ? found.id : (await call(GISTS, { method: 'POST', body: JSON.stringify({ description: 'po.wor gym sync (locked with your passphrase)', public: false, files: { [GIST_FILE]: { content: '{}' } } }) })).id;
    onGist(gist); return gist;
  }
  async function read() {
    const g = await call(`${GISTS}/${await find()}`), f = g.files[GIST_FILE];
    if (!f) return '';
    const t = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content; // a big file comes cut short: read it whole
    if (!t || t === '{}') return '';
    try { return await unlock(t, pass); } catch { throw oops('GitHub: wrong passphrase (it must be the same on every device)'); }
  }
  async function write(text) {
    await call(`${GISTS}/${await find()}`, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content: await lock(text, pass) } } }) });
  }
  return { read, write };
}

const api = { KEYS, mergeLog, mergeDays, mergeState, createFileSync, gistFile };
globalThis.Cloud = api;
if (typeof module !== 'undefined') module.exports = api;
})();
