// static.js: lets the study page work with no Node server too, like on GitHub Pages.
//
// On the Mac (npm start, http://localhost:3000) nothing here changes anything: server.js answers.
// Anywhere else (the website, or a plain file server) there is no server, so the page asks for
// api/... and this file answers instead:
//   api/syntax          read ../data/langs.json, then ../data/<id>.json for each language
//   api/syntax/<lang>   save in this browser (localStorage), on top of the JSON files
//   api/lessons         ../data/lessons.json
//   api/learn           ../data/learn.json
//   api/run             JavaScript runs in a hidden frame; Python, C and the rest need the Mac
// Load it first, before the other scripts.

const HAS_SERVER = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') && location.port === '3000';

if (!HAS_SERVER) {
  const realFetch = window.fetch.bind(window);
  const DATA = '../data/';
  const SAVED = 'study-saved-cards';   // { html: [items you added or changed], ... }

  // What you saved in this browser. Blocked storage (a private window): nothing saved.
  const readSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED)) || {}; } catch (e) { return {}; } };
  const answer = (data) => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
  const readJSON = (name) => realFetch(DATA + name + '.json', { cache: 'no-cache' }).then((r) => r.json());   // no-cache: ask each time, so new cards show at once

  // The JSON file's items, with your own saved items laid over them (same id: yours wins)
  function merge(items, mine) {
    const out = items.slice();
    for (const item of mine || []) {
      const index = out.findIndex((i) => i.id === item.id);
      if (index === -1) out.push(item);
      else out[index] = Object.assign({}, out[index], item);
    }
    return out;
  }

  async function allSyntax() {
    const langs = await readJSON('langs');
    const saved = readSaved();
    return Promise.all(langs.map(async (lang) => ({ ...lang, items: merge(await readJSON(lang.id), saved[lang.id]) })));
  }

  // The same fields server.js keeps
  function saveItem(langId, body) {
    const item = {
      id: body.id || Date.now().toString(),
      category: body.category || 'General',
      syntax: body.syntax,
      explain: body.explain || '',
      example: body.example || '',
      remember: body.remember || '',
      builtFrom: body.builtFrom || '',
      mastered: Boolean(body.mastered)
    };
    const saved = readSaved();
    saved[langId] = merge(saved[langId] || [], [item]);
    try { localStorage.setItem(SAVED, JSON.stringify(saved)); } catch (e) {}
    return item;
  }

  // ===== Running JavaScript without Node =====

  // Print a value the way Node's console.log does, for the simple cases lessons use
  function show(value, nested) {
    if (typeof value === 'string') return nested ? "'" + value + "'" : value;
    if (Array.isArray(value)) return value.length ? '[ ' + value.map((v) => show(v, true)).join(', ') + ' ]' : '[]';
    if (value && typeof value === 'object') {
      const keys = Object.keys(value);
      if (!keys.length) return '{}';
      return '{ ' + keys.map((k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : "'" + k + "'") + ': ' + show(value[k], true)).join(', ') + ' }';
    }
    return String(value);
  }

  // Run code in a sealed-off frame. Gives back what it printed, like server.js: { output, ok }.
  function runInFrame(code) {
    return new Promise((resolve) => {
      const frame = document.createElement('iframe');
      frame.sandbox = 'allow-scripts';
      frame.hidden = true;
      const lines = [];
      let ok = true;
      const finish = () => {
        window.removeEventListener('message', listen);
        frame.remove();
        resolve({ output: lines.join('\n') || '(no output)', ok });
      };
      const timer = setTimeout(() => { lines.push('(stopped: it ran longer than 5 seconds)'); ok = false; finish(); }, 5000);
      function listen(event) {
        if (event.source !== frame.contentWindow) return;
        const { kind, text } = event.data;
        if (kind === 'log') lines.push(text);
        if (kind === 'error') { lines.push(text); ok = false; }
        if (kind === 'done') { clearTimeout(timer); setTimeout(finish, 50); }   // a moment for anything printed just after
      }
      window.addEventListener('message', listen);
      // In the frame: console.log and errors come back here, and "done" is sent once the code
      // and every setTimeout it started have finished. All our names start with __study,
      // and your code runs inside { }, so it can use names like show, top or window.
      // Error line numbers count from the top of the frame's page, so take away the lines before the code.
      const head = '<script>const __studyShow = ' + show.toString() + ';\n' +
        'console.log = (...v) => parent.postMessage({ kind: "log", text: v.map((x) => __studyShow(x)).join(" ") }, "*");\n' +
        'window.onerror = (message, source, line) => { parent.postMessage({ kind: "error", text: "main.js:" + (line - OFFSET) + "\\n" + String(message).replace(/^Uncaught /, "") }, "*"); };\n' +
        'const __studyTimers = new Set(), __studySet = setTimeout, __studyClear = clearTimeout; let __studyEnded = false, __studyBusy = 0;\n' +
        // checked a tick later, so code that goes on after an await can start its next timer first
        'const __studyCheck = () => __studySet(() => { if (__studyEnded && !__studyTimers.size && !__studyBusy) parent.postMessage({ kind: "done" }, "*"); }, 0);\n' +
        // crypto.subtle and fetch aren\'t timers: count them as work until they settle
        'const __studyTrack = (obj, name) => { const f = obj[name]; if (typeof f === "function") obj[name] = function (...a) { __studyBusy++; return Promise.resolve(f.apply(this, a)).finally(() => { __studyBusy--; __studyCheck(); }); }; };\n' +
        'if (window.crypto && crypto.subtle) for (const n of ["importKey", "deriveKey", "deriveBits", "encrypt", "decrypt", "digest", "generateKey", "sign", "verify", "exportKey"]) __studyTrack(SubtleCrypto.prototype, n);\n' +
        '__studyTrack(window, "fetch");\n' +
        'setTimeout = (f, ms, ...a) => { const id = __studySet(() => { __studyTimers.delete(id); try { if (typeof f === "function") f(...a); } finally { __studyCheck(); } }, ms); __studyTimers.add(id); return id; };\n' +
        'clearTimeout = (id) => { __studyTimers.delete(id); __studyClear(id); __studyCheck(); };\n' +   // checked a moment later: the code may start a new timer right after

        '<\/script><script>{\n';
      const offset = head.split('\n').length - 1;   // lines before the code
      frame.srcdoc = head.replace('OFFSET', offset) + code + '\n}<\/script><script>__studyEnded = true; __studyCheck();<\/script>';
      document.body.append(frame);
    });
  }

  function run(body) {
    const code = String(body.code || '');
    const js = body.lang === 'node' || body.lang === 'hardware';   // app.js sends JavaScript as node
    if (js && !/\brequire\s*\(|\bprocess\.|\bimport\s/.test(code)) return runInFrame(code);
    return { output: 'This runs on your Mac: open Terminal, cd study, npm start, then http://localhost:3000.', ok: false };   // ok: false, so Test doesn't take this as the answer
  }

  // Answer the page's api/... requests; everything else goes out as normal
  window.fetch = async function (url, options) {
    const path = String(url);
    if (!path.startsWith('api/')) return realFetch(url, options);
    const body = options && options.body ? JSON.parse(options.body) : {};
    if (path === 'api/syntax') return answer(await allSyntax());
    if (path === 'api/lessons') return answer(await readJSON('lessons'));
    if (path === 'api/learn') return answer(await readJSON('learn'));
    if (path === 'api/run') return answer(await run(body));
    if (path.startsWith('api/syntax/')) return answer(saveItem(path.slice('api/syntax/'.length), body));
    return new Response('Not found', { status: 404 });
  };
}
