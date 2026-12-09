// Sync between your devices through one JSON file in iCloud Drive (po.wor/gym.json), apart from the
// planner. Each device keeps working in localStorage; the file is where they meet. The workout log
// from both sides is joined, each setting takes the newest.
(function () {
const KEYS = ['gym.pending.v1', 'gym.stretch.v1', 'gym.gen.v1', 'gym.gym', 'gym.rest', 'gym.alert', 'gym.days.v1', 'gym.trainer.v1'];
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
function createFileSync({ storage, now = Date.now, onPulled = () => {}, onStatus = () => {} }) {
  const get = k => storage.getItem(k);
  const stamps = () => { try { return JSON.parse(get(STAMPS)) || {}; } catch { return {}; } };
  const local = () => { const data = {}; for (const k of KEYS) { const v = get(k); if (v != null) data[k] = v; } return { data, stamps: stamps() }; };
  const EMPTY = { data: {}, stamps: {} };
  const text = st => JSON.stringify({ kind: 'gym', v: 1, ...st }, null, 1);
  let file = null, status = { ok: true, msg: '' }, busy = null, again = false, timer = null;
  const say = (ok, msg) => { status = { ok, msg }; onStatus(status); };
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
    say(true, 'iCloud ✓ ' + new Date(now()).toTimeString().slice(0, 5));
  }
  // one at a time; a change during a sync syncs again right after
  function sync() {
    if (!file) return Promise.resolve();
    if (busy) { again = true; return busy; }
    busy = (async () => {
      try { do { again = false; await syncOnce(); } while (again); }
      catch (e) { say(false, e.name === 'NotAllowedError' ? 'tap to turn iCloud back on' : 'could not reach the iCloud file'); }
      finally { busy = null; }
    })();
    return busy;
  }
  // a gym key was saved on this device: note when, and save to the file shortly
  function changed(k) {
    if (!KEYS.includes(k)) return;
    const s = stamps(); s[k] = now(); storage.setItem(STAMPS, JSON.stringify(s));
    clearTimeout(timer); timer = setTimeout(sync, 800);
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

const api = { KEYS, mergeLog, mergeDays, mergeState, createFileSync };
globalThis.Cloud = api;
if (typeof module !== 'undefined') module.exports = api;
})();
