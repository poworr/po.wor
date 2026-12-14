// cloud-ai.js: a cloud AI with your own key (Claude, OpenAI, Gemini or OpenRouter), for when Chrome's AI and
// Ollama can't run here (like on the phone). It is the 'cloud' provider of js/ai.js: last in ideaAI.order.
//
// The keys: typed in the notebook's settings box (⌥,), locked with one passphrase (js/sync.js passLock: PBKDF2 + AES-GCM) and kept
// in this browser only (localStorage 'po.wor:cloud-ai'). Never in backups, the autosave file or sync.
// The first time a visit needs one, a small box asks for the passphrase; the keys then stay open
// until this tab closes (sessionStorage 'po.wor:cloud-keys').
// Every service is called straight from the page, with no library in between (each one allows this site:
// checked 2026-12-14). Model names come from each service's own list, never guessed.

(() => {

const SERVICES = {
  anthropic: {
    name: 'Claude',
    first: 'claude-haiku-5-5',   // you picked Haiku 5.5: fast and cheap for keywords
    async models(key) {
      const r = await call('https://api.anthropic.com/v1/models?limit=100', { headers: claudeHeaders(key) });
      return r.data.map((m) => m.id);
    },
    // Haiku 5.5: thinking is on and can't take a temperature; effort low is enough for keywords and themes.
    // output_config.format: the answer fits the JSON schema.
    async ask(key, model, system, user, schema) {
      const r = await call('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { ...claudeHeaders(key), 'content-type': 'application/json' },
        body: JSON.stringify({
          model, max_tokens: schema ? 16000 : 4000, system,
          messages: [{ role: 'user', content: user }],
          output_config: { effort: 'low', ...(schema ? { format: { type: 'json_schema', schema: strict(schema) } } : {}) }
        })
      });
      if (r.stop_reason === 'refusal') throw new Error('Claude declined this one');
      return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    }
  },
  openai: {
    name: 'OpenAI',
    async models(key) {
      const r = await call('https://api.openai.com/v1/models', { headers: { authorization: 'Bearer ' + key } });
      return r.data.map((m) => m.id).filter((id) => /^(gpt|o\d|chatgpt)/.test(id)).sort();
    },
    ask: (key, model, system, user, schema) => chat('https://api.openai.com/v1/chat/completions', key, model, system, user, schema)
  },
  gemini: {
    name: 'Gemini',
    async models(key) {
      const r = await call('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      return r.models.filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
    },
    // JSON answers: responseMimeType, and the shape in the instruction
    async ask(key, model, system, user, schema) {
      const r = await call('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system + (schema ? '\nAnswer with JSON that fits this schema: ' + JSON.stringify(schema) : '') }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          ...(schema ? { generationConfig: { responseMimeType: 'application/json' } } : {})
        })
      });
      const parts = r.candidates?.[0]?.content?.parts;
      if (!parts) throw new Error('Gemini gave no answer' + (r.promptFeedback?.blockReason ? ' (' + r.promptFeedback.blockReason + ')' : ''));
      return parts.map((p) => p.text || '').join('');
    }
  },
  openrouter: {
    name: 'OpenRouter',
    async models() {
      const r = await call('https://openrouter.ai/api/v1/models');
      return r.data.map((m) => m.id).sort();
    },
    ask: (key, model, system, user, schema) => chat('https://openrouter.ai/api/v1/chat/completions', key, model, system, user, schema)
  }
};

const claudeHeaders = (key) => ({ 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' });

// OpenAI and OpenRouter: the same chat request. A schema: response_format json_schema, strict.
async function chat(url, key, model, system, user, schema) {
  const r = await call(url, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: strict(schema) } } } : {})
    })
  });
  return r.choices?.[0]?.message?.content || '';
}

// Strict schemas: every object says it has no other fields, and all of them are required
function strict(schema) {
  if (Array.isArray(schema)) return schema.map(strict);
  if (!schema || typeof schema !== 'object') return schema;
  const out = Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, strict(v)]));
  if (out.type === 'object' && out.properties) {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties);
  }
  return out;
}

// fetch → JSON, with the service's own error message when it says no
async function call(url, options = {}) {
  let response;
  try { response = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) }); } catch (e) {
    throw new Error(e.name === 'TimeoutError' ? 'the cloud AI took too long' : "couldn't reach the cloud AI (offline?)");
  }
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch (e) { body = null; }
  if (!response.ok) {
    const said = body?.error?.message || body?.error || text.slice(0, 120);
    throw new Error((response.status === 401 || response.status === 403 ? 'the key was refused: ' : 'the cloud AI said: ') + (typeof said === 'string' ? said : JSON.stringify(said)));
  }
  return body;
}

// ===== The saved settings and the keys =====
// po.wor:cloud-ai = { use: 'anthropic', check: lock('po.wor', pass), services: { anthropic: { model, key: lock(key, pass) }, … } }
const saved = () => { try { return JSON.parse(localStorage.getItem('po.wor:cloud-ai')) || { services: {} }; } catch (e) { return { services: {} }; } };
const keep = (s) => localStorage.setItem('po.wor:cloud-ai', JSON.stringify(s));
const openKeys = () => { try { return JSON.parse(sessionStorage.getItem('po.wor:cloud-keys')) || null; } catch (e) { return null; } };

// The passphrase → every key, open until this tab closes. Throws when it's the wrong passphrase.
async function openWith(pass) {
  const s = saved();
  if (s.check) await passLock.unlock(s.check, pass);   // the wrong passphrase fails here
  const keys = {};
  for (const [id, service] of Object.entries(s.services)) if (service.key) keys[id] = await passLock.unlock(service.key, pass);
  sessionStorage.setItem('po.wor:cloud-keys', JSON.stringify(keys));
  return keys;
}

// The small box that asks for the passphrase (null: you closed it)
function askPassphrase(why, choose = false) {
  return new Promise((done) => {
    const box = document.createElement('dialog');
    box.className = 'sync-box pass-box';
    box.innerHTML = '<h2></h2><p class="note-muted"></p>' +
      '<label>passphrase <input type="password" autocomplete="off"></label>' +
      (choose ? '<label>again <input type="password" autocomplete="off"></label>' : '') +
      '<p class="sync-message"></p><button type="button" class="pass-ok"></button> <button type="button" class="pass-cancel">cancel</button>';
    box.querySelector('h2').textContent = choose ? 'pick a passphrase for your AI keys' : 'unlock your AI keys';
    box.querySelector('.note-muted').textContent = why;
    box.querySelector('.pass-ok').textContent = choose ? 'lock the keys' : 'unlock';
    const [first, second] = box.querySelectorAll('input');
    const finish = (value) => { box.close(); box.remove(); done(value); };
    const ok = () => {
      if (!first.value) return;
      if (choose && first.value !== second.value) { box.querySelector('.sync-message').textContent = "the two don't match"; return; }
      finish(first.value);
    };
    box.querySelector('.pass-ok').addEventListener('click', ok);
    box.querySelector('.pass-cancel').addEventListener('click', () => finish(null));
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    box.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
    document.body.append(box);
    box.showModal();
    first.focus();
  });
}

// The keys, asking for the passphrase if they're locked. Tries again on a wrong passphrase.
async function keys(why) {
  const open = openKeys();
  if (open) return open;
  let message = why;
  for (;;) {
    const pass = await askPassphrase(message);
    if (pass === null) throw new Error('the AI keys are locked');
    try { return await openWith(pass); } catch (e) { message = 'that passphrase is wrong, try again'; }
  }
}

// ===== The 'cloud' provider of js/ai.js =====
const chosen = () => { const s = saved(); return s.use && s.services[s.use]?.key ? s.use : null; };
async function ask(system, user, schema, progress) {
  const id = chosen();
  if (!id) throw new Error('no cloud AI key yet (settings → AI)');
  const service = SERVICES[id];
  const model = saved().services[id].model || service.first;
  if (!model) throw new Error('pick a ' + service.name + ' model in settings → AI');
  const key = (await keys('Chrome\'s AI and Ollama aren\'t here, so ' + service.name + ' (cloud) will do it.'))[id];
  progress?.('asking ' + service.name + ' (cloud)…');
  return service.ask(key, model, system, user, schema);
}
Object.assign(ideaAI.providers.cloud, {
  name: 'the cloud AI',
  available: async () => !!chosen(),
  summarize: (text, progress, avoid) => ask(IDEA_PROMPT, avoid ? text + '\n\n(Use different keywords than: ' + avoid + ')' : text, null, progress),   // js/ai.js
  ask
});
if (!ideaAI.order.includes('cloud')) ideaAI.order.push('cloud');   // only after Chrome's AI and Ollama

// ===== The settings box → AI (notebook.html) =====
const list = document.getElementById('cloud-ai');
if (list) {
  let pass = null;   // the passphrase, while this page is open (to lock a new key)
  const say = (text) => { document.getElementById('settings-message').textContent = text; };

  // The passphrase: a new one the first time, otherwise the one the keys are locked with
  async function passphrase() {
    if (pass) return pass;
    const s = saved();
    if (!s.check) {
      const p = await askPassphrase('One passphrase locks all your AI keys. It is never saved: if you forget it, type the keys again.', true);
      if (!p) return null;
      s.check = await passLock.lock('po.wor', p);
      keep(s);
      return (pass = p);
    }
    for (let message = 'to lock the new key with the others';;) {
      const p = await askPassphrase(message);
      if (p === null) return null;
      try { await openWith(p); return (pass = p); } catch (e) { message = 'that passphrase is wrong, try again'; }
    }
  }

  function draw() {
    const s = saved();
    list.replaceChildren(...Object.entries(SERVICES).map(([id, service]) => {
      const mine = s.services[id] || {};
      const row = document.createElement('div');
      row.className = 'cloud-row';
      row.dataset.service = id;

      const use = Object.assign(document.createElement('input'), { type: 'radio', name: 'cloud-use', checked: s.use === id && !!mine.key, disabled: !mine.key });
      use.setAttribute('aria-label', 'use ' + service.name);
      use.addEventListener('change', () => { const t = saved(); t.use = id; keep(t); draw(); });
      const name = Object.assign(document.createElement('span'), { className: 'cloud-name', textContent: service.name });

      const keyButton = Object.assign(document.createElement('button'), { type: 'button', textContent: mine.key ? 'key saved · change' : 'add key' });
      keyButton.addEventListener('click', () => {
        const input = Object.assign(document.createElement('input'), { type: 'password', className: 'cloud-key', placeholder: service.name + ' API key', autocomplete: 'off', spellcheck: false });
        input.setAttribute('aria-label', service.name + ' API key');
        const save = Object.assign(document.createElement('button'), { type: 'button', textContent: 'save' });
        const done = async () => {
          const key = input.value.trim();
          if (!key) { draw(); return; }
          const p = await passphrase();
          if (!p) { draw(); return; }
          const t = saved();
          t.services[id] = { ...t.services[id], key: await passLock.lock(key, p) };
          if (!t.use || !t.services[t.use]?.key) t.use = id;
          keep(t);
          const open = openKeys() || {};
          open[id] = key;
          sessionStorage.setItem('po.wor:cloud-keys', JSON.stringify(open));
          say(service.name + ' key saved, locked with your passphrase');
          draw();
          loadModels(id);
        };
        save.addEventListener('click', done);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } else if (e.key === 'Escape') draw(); });
        keyButton.replaceWith(input, save);
        input.focus();
      });

      const model = Object.assign(document.createElement('select'), { className: 'cloud-model', disabled: !mine.key });
      model.setAttribute('aria-label', service.name + ' model');
      const current = mine.model || service.first || '';
      model.append(Object.assign(document.createElement('option'), { value: current, textContent: current || 'pick a model' }));
      model.addEventListener('focus', () => { if (model.options.length < 2) loadModels(id); }, { once: true });
      model.addEventListener('change', () => { const t = saved(); t.services[id] = { ...t.services[id], model: model.value }; keep(t); say(service.name + ' will use ' + model.value); });

      const forget = Object.assign(document.createElement('button'), { type: 'button', textContent: 'remove', hidden: !mine.key });
      forget.addEventListener('click', () => {
        const t = saved();
        delete t.services[id];
        if (t.use === id) t.use = Object.keys(t.services).find((k) => t.services[k].key) || null;
        keep(t);
        const open = openKeys();
        if (open) { delete open[id]; sessionStorage.setItem('po.wor:cloud-keys', JSON.stringify(open)); }
        say(service.name + ' key removed from this browser');
        draw();
      });

      row.append(use, name, keyButton, model, forget);
      return row;
    }));
  }

  // The service's own model list → the picker (it needs the key, so it may ask for the passphrase)
  async function loadModels(id) {
    const service = SERVICES[id];
    const select = list.querySelector('[data-service="' + id + '"] .cloud-model');
    try {
      const key = (await keys('to read ' + service.name + "'s model list"))[id];
      const names = await service.models(key);
      const current = select.value;
      select.replaceChildren(...[...new Set([current, ...names].filter(Boolean))].map((n) => Object.assign(document.createElement('option'), { value: n, textContent: n })));
      select.value = current || names[0];
      if (!current && names[0]) { const t = saved(); t.services[id].model = names[0]; keep(t); }
    } catch (e) {
      say(service.name + ': ' + e.message);
    }
  }

  draw();
}

})();
