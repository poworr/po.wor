// Saving and syncing: one claude.ai db document per day, plus a local queue for when the
// db can't be reached. Day doc: data/users/<uid>/log/days/<YYYY-MM-DD> =
// {date, sets: {<id>: set | null (deleted)}, plan?: [{n, sets, reps}]}.
(function () {
const Logic = typeof module !== 'undefined' ? require('./logic.js') : globalThis.Logic;
const KEY = 'gym.pending.v1';
const DAYS_PATH = uid => `data/users/${uid}/log/days`;
const PREFS_PATH = uid => `data/users/${uid}/prefs`; // {push?: [names], pull?: [...], legs?: [...]}

function createSync({ db, uid, storage, onChange = () => {}, autoRetry = true }) {
  let server = new Map();          // date -> day body from the db
  let prefs = {};                  // presets doc from the db
  let live = false;                // got a confirmed snapshot from the db
  let syncedAt = null;             // when the db last confirmed we're up to date
  let pending = load();            // [{op:'set', set} | {op:'del', id, date} | {op:'plan', date, plan}]
  let chain = Promise.resolve();

  function load() {
    try { return JSON.parse(storage.getItem(KEY) || '[]'); } catch { return []; }
  }
  function save() {
    try { storage.setItem(KEY, JSON.stringify(pending)); } catch { /* private window etc.: keep in memory */ }
  }

  function all() {
    const byId = new Map();
    for (const day of server.values()) {
      for (const [id, s] of Object.entries(day.sets || {})) if (s) byId.set(id, s);
    }
    for (const p of pending) {
      if (p.op === 'set') byId.set(p.set.id, p.set);
      if (p.op === 'del') byId.delete(p.id);
    }
    return [...byId.values()].sort((a, b) => a.t - b.t);
  }

  function pendingIds() {
    return new Set(pending.filter(p => p.op === 'set').map(p => p.set.id));
  }

  function planFor(date) {
    const mine = pending.filter(p => p.op === 'plan' && p.date === date).pop();
    if (mine) return mine.plan;
    return (server.get(date) && server.get(date).plan) || null;
  }

  function queue(op) { pending.push(op); save(); onChange(); flush(); }

  function add(fields, ex, date) {
    const now = new Date();
    const set = { ...fields, id: Logic.newId(), ex, date: date || Logic.localDay(now), t: now.getTime() };
    queue({ op: 'set', set });
    return set;
  }
  function remove(id) {
    const s = all().find(x => x.id === id);
    if (s) queue({ op: 'del', id, date: s.date });
  }
  function setPlan(date, plan) { queue({ op: 'plan', date, plan, at: Date.now() }); } // at: the newest wins when two devices merge
  function update(id, patch) {
    const s = all().find(x => x.id === id);
    if (s) queue({ op: 'set', set: { ...s, ...patch, u: Date.now() } }); // u: when it was changed
  }
  function presets() {
    const out = { ...prefs };
    for (const p of pending) if (p.op === 'preset') out[p.type] = p.names;
    return out;
  }
  function setPreset(type, names) { queue({ op: 'preset', type, names, at: Date.now() }); }

  async function write(date, body, path = `${DAYS_PATH(uid)}/${date}`, first = { date }) {
    const ref = db.doc(path);
    try {
      await ref.update(body);           // merges, so another device's sets stay
    } catch (e) {
      if (!e || e.code !== 'invalid_argument') throw e;
      if ((await ref.get()).exists) throw e; // rejected for another reason: never overwrite the day
      await ref.set({ ...first, ...body }); // first write of the day
    }
  }
  const bodyOf = p => (p.op === 'set' ? { sets: { [p.set.id]: p.set } }
    : p.op === 'del' ? { sets: { [p.id]: null } } : { plan: p.plan });
  const dateOf = p => (p.op === 'set' ? p.set.date : p.date);

  async function run() {
    if (!db || !uid) return;
    let sent = false;
    while (pending.length) {
      const p = pending[0];
      if (p.op === 'preset') {
        try { await write(null, { [p.type]: p.names }, PREFS_PATH(uid), {}); } catch { break; }
        prefs = { ...prefs, [p.type]: p.names }; pending.shift(); save(); sent = true; continue;
      }
      try { await write(dateOf(p), bodyOf(p)); } catch { break; }
      // keep what the db now holds, so the set never blinks out before the snapshot arrives
      const day = server.get(dateOf(p)) || { date: dateOf(p), sets: {} };
      const b = bodyOf(p);
      server.set(dateOf(p), { ...day, ...('plan' in b ? { plan: b.plan } : {}), sets: { ...day.sets, ...(b.sets || {}) } });
      pending.shift(); save(); sent = true;
    }
    if ((sent || live) && !pending.length) syncedAt = Date.now(); // a confirmed write, or nothing to send while the db is live
    if (sent) onChange();
  }
  function flush() { chain = chain.then(run, run); return chain; }

  if (db && uid) {
    db.doc(`data/users/${uid}/log`).collection('days').orderBy('date', 'desc').limit(400).onSnapshot(snap => {
      server = new Map(snap.docs.filter(d => d.exists).map(d => [d.id, d.data()]));
      if (!snap.metadata.fromCache) { live = true; if (!pending.length) syncedAt = Date.now(); }
      onChange();
    }, () => { live = false; onChange(); });
    db.doc(PREFS_PATH(uid)).onSnapshot(snap => { prefs = (snap.exists && snap.data()) || {}; onChange(); }, () => {});
    if (autoRetry && typeof addEventListener === 'function') {
      addEventListener('online', flush);
      setInterval(() => { if (pending.length) flush(); }, 30000);
    }
    flush();
  }

  return { add, update, remove, all, pendingIds, setPlan, planFor, presets, setPreset, flush, isLive: () => live,
    pendingCount: () => pending.length, lastSynced: () => syncedAt };
}

const api = { createSync, DAYS_PATH, PREFS_PATH };
globalThis.Sync = api;
if (typeof module !== 'undefined') module.exports = api;
})();
