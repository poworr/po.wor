// Auto sync between your devices through one private GitHub gist (a small file only your account can
// edit), separate from anything else. Each device keeps working offline in localStorage; after every
// change, and when the page opens or comes back, it reads the gist, joins both sides and writes the
// result back. The token (gist access only) stays on the device and is never synced.
(function () {
const KEYS = ['gym.pending.v1', 'gym.stretch.v1', 'gym.gen.v1', 'gym.gym', 'gym.rest', 'gym.alert'];
const LOG = 'gym.pending.v1', TOKEN = 'gym.cloud.token', GIST = 'gym.cloud.gist', STAMPS = 'gym.cloud.stamps';
const FILE = 'gym.json', DESC = 'po.wor gym sync';
const API = 'https://api.github.com';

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
    const from = !hb ? a : !ha ? b : (b.stamps[k] || 0) > (a.stamps[k] || 0) ? b : a;
    data[k] = from.data[k]; stamps[k] = from.stamps[k] || 0;
  }
  return { data, stamps };
}

function createCloud({ storage, fetch, now = Date.now, onPulled = () => {}, onStatus = () => {} }) {
  const get = k => storage.getItem(k);
  const stamps = () => { try { return JSON.parse(get(STAMPS)) || {}; } catch { return {}; } };
  const local = () => { const data = {}; for (const k of KEYS) { const v = get(k); if (v != null) data[k] = v; } return { data, stamps: stamps() }; };
  const text = st => JSON.stringify({ v: 1, ...st });
  let status = { ok: true, msg: '' }, busy = null, again = false, timer = null;
  const say = (ok, msg) => { status = { ok, msg }; onStatus(status); };

  async function call(path, method = 'GET', body) {
    const r = await fetch(API + path, { method, cache: 'no-store',
      headers: { Authorization: 'token ' + get(TOKEN), Accept: 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}) });
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error('GitHub did not accept the token'), { token: true });
    if (r.status === 404) throw Object.assign(new Error('the sync file is gone'), { gone: true });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    return r.json();
  }
  async function readRemote() {
    const g = await call('/gists/' + get(GIST)), f = g.files && g.files[FILE];
    let t = f && f.content; if (f && f.truncated && f.raw_url) t = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
    try { const j = JSON.parse(t); return { data: j.data || {}, stamps: j.stamps || {} }; } catch { return { data: {}, stamps: {} }; }
  }

  async function syncOnce() {
    const remote = await readRemote(), mine = local(), merged = mergeState(mine, remote);
    let pulled = false;
    for (const k of KEYS) if (merged.data[k] != null && merged.data[k] !== mine.data[k]) { storage.setItem(k, merged.data[k]); pulled = true; }
    storage.setItem(STAMPS, JSON.stringify({ ...mine.stamps, ...merged.stamps }));
    if (text(merged) !== text(mergeState(remote, { data: {}, stamps: {} }))) await call('/gists/' + get(GIST), 'PATCH', { files: { [FILE]: { content: text(merged) } } });
    if (pulled) onPulled();
    say(true, 'synced ' + new Date(now()).toTimeString().slice(0, 5));
  }
  // one sync at a time; a change during a sync syncs again right after
  function sync() {
    if (!get(TOKEN) || !get(GIST)) return Promise.resolve();
    if (busy) { again = true; return busy; }
    busy = (async () => {
      try { do { again = false; await syncOnce(); } while (again); }
      catch (e) { say(false, e.token ? 'GitHub did not accept the token: connect again' : e.gone ? 'the sync file is gone: connect again' : 'offline: will sync when back online'); }
      finally { busy = null; }
    })();
    return busy;
  }
  // a gym key was saved on this device: note when, and send it shortly (several quick changes go together)
  function changed(k) {
    if (!KEYS.includes(k)) return;
    const s = stamps(); s[k] = now(); storage.setItem(STAMPS, JSON.stringify(s));
    clearTimeout(timer); timer = setTimeout(sync, 1500);
  }
  // first time on a device: find the gym sync gist (or make it, private), then sync
  async function connect(token) {
    token = String(token || '').trim(); if (!token) return { ok: false, msg: 'paste the token first' };
    const before = get(TOKEN); storage.setItem(TOKEN, token);
    try {
      const list = await call('/gists?per_page=100');
      let g = list.find(x => x.description === DESC && x.files && x.files[FILE]);
      if (!g) g = await call('/gists', 'POST', { description: DESC, public: false, files: { [FILE]: { content: text({ data: {}, stamps: {} }) } } });
      storage.setItem(GIST, g.id);
      await sync();
      return status.ok ? { ok: true, msg: status.msg } : status;
    } catch (e) {
      if (before) storage.setItem(TOKEN, before); else storage.removeItem(TOKEN);
      return { ok: false, msg: e.token ? 'GitHub did not accept that token' : 'could not reach GitHub: ' + e.message };
    }
  }
  function disconnect() { storage.removeItem(TOKEN); storage.removeItem(GIST); say(true, ''); }
  // a backup file of just the gym, and reading one back in (joined, like a sync)
  function exportText() { return text(local()); }
  function importText(t) {
    let j; try { j = JSON.parse(t); } catch { return 'could not read that file'; }
    const theirs = j.data ? { data: j.data, stamps: j.stamps || {} } : { data: j.gym || {}, stamps: {} }; // also po.wor planner backups with a gym part
    const mine = local(), merged = mergeState(mine, theirs);
    for (const k of KEYS) if (merged.data[k] != null && merged.data[k] !== mine.data[k]) { storage.setItem(k, merged.data[k]); changed(k); }
    onPulled(); return 'added from the file';
  }
  return { sync, changed, connect, disconnect, exportText, importText,
    connected: () => !!(get(TOKEN) && get(GIST)), status: () => status };
}

const api = { KEYS, mergeLog, mergeState, createCloud };
globalThis.Cloud = api;
if (typeof module !== 'undefined') module.exports = api;
})();
