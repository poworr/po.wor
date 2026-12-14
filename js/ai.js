// ai.js: turn a note into short keywords, for "Sum to idea" (js/ideas.js),
// and sort ideas into themes, for the ideas board (themeIdeas, js/scan.js).
// One function, summarizeToIdea(text) → keywords, in front of the providers below.
// It tries them in order and uses the first that can run here.
// A provider: { name, available() → true/false, summarize(text, progress, avoid) → the model's answer }
//   progress(message): shown on the button while it works (like the model downloading)
//   avoid: the keywords it gave last time (regenerate): asks for different ones
//   ask(system, user, schema, progress) → JSON text that fits schema (the board's themes; not every provider has it)

const IDEA_PROMPT =
  'Turn the following personal note into one idea written as 3–7 simple keywords.\n' +
  "Keep the writer's meaning and words. No full sentences, no punctuation at the end, nothing added.\n" +
  'Return only the keywords.';

// ===== Chrome's built-in AI (Gemini Nano, on this computer) =====
// Docs (checked 2026-12-14): developer.chrome.com/docs/ai/prompt-api and /summarizer-api
//   LanguageModel (Prompt API): web pages from Chrome 148. Takes the instruction above as a system prompt.
//   Summarizer: Chrome 138+. Only fixed styles (a headline), so it's the second choice.
//   availability() → 'unavailable' | 'downloadable' | 'downloading' | 'available'
//   The first create() downloads the model (about 22 GB free needed), and must follow a click: the Sum to idea click.
//   Computers only (macOS 13+, Windows, Linux); not phones, not Safari, not the Mac app.
const LANGUAGES = { expectedInputs: [{ type: 'text', languages: ['en', 'ja'] }], expectedOutputs: [{ type: 'text', languages: ['en', 'ja'] }] };
async function availabilityOf(api, options) {
  try { return await api.availability(options); } catch (e) { return 'unavailable'; }
}
// Which Chrome API to use here, with which options (null: none)
async function chromeApi() {
  if ('LanguageModel' in self) {
    for (const options of [LANGUAGES, {}]) {   // English and Japanese, or whatever this Chrome has
      const state = await availabilityOf(self.LanguageModel, options);
      if (state !== 'unavailable') return { api: 'prompt', options, state };
    }
  }
  if ('Summarizer' in self) {
    const state = await availabilityOf(self.Summarizer, {});
    if (state !== 'unavailable') return { api: 'summarizer', options: {}, state };
  }
  return null;
}
// What the model is asked: your text, and for regenerate the keywords not to give again
const ask = (text, avoid) => (avoid ? text + '\n\n(Use different keywords than: ' + avoid + ')' : text);
const downloading = (progress) => (m) => m.addEventListener('downloadprogress', (e) => progress?.('downloading the AI model ' + Math.round(e.loaded * 100) + '%'));

const chrome = {
  name: "Chrome's built-in AI",
  available: async () => !!(await chromeApi()),
  async summarize(text, progress, avoid) {
    const use = await chromeApi();
    if (!use) throw new Error("Chrome's built-in AI isn't on this device");
    if (use.state === 'downloadable' && navigator.userActivation && !navigator.userActivation.isActive) {
      throw new Error("click Sum to idea to download Chrome's AI model");
    }
    if (use.state !== 'available') progress?.('getting the AI model ready…');
    if (use.api === 'prompt') {
      const session = await self.LanguageModel.create({
        ...use.options,
        initialPrompts: [{ role: 'system', content: IDEA_PROMPT }],
        monitor: downloading(progress)
      });
      try { return await session.prompt(ask(text, avoid)); } finally { session.destroy?.(); }
    }
    const summarizer = await self.Summarizer.create({ type: 'headline', format: 'plain-text', length: 'short', sharedContext: IDEA_PROMPT, monitor: downloading(progress) });
    try { return await summarizer.summarize(text, { context: IDEA_PROMPT }); } finally { summarizer.destroy?.(); }
  },
  // Only the Prompt API can do this (the Summarizer only summarizes). responseConstraint: the answer fits the JSON schema.
  async ask(system, user, schema, progress) {
    const use = await chromeApi();
    if (use?.api !== 'prompt') throw new Error("Chrome's built-in AI here can only summarize");
    if (use.state === 'downloadable' && navigator.userActivation && !navigator.userActivation.isActive) {
      throw new Error("click again to download Chrome's AI model");
    }
    const session = await self.LanguageModel.create({ ...use.options, initialPrompts: [{ role: 'system', content: system }], monitor: downloading(progress) });
    try { return await session.prompt(user, { responseConstraint: schema }); } finally { session.destroy?.(); }
  }
};

// ===== Ollama on this computer (localhost:11434), when Chrome's AI isn't here =====
// Docs (checked 2026-12-14): docs.ollama.com/api/chat and /faq
//   POST /api/chat { model, messages, stream: false } → { message: { content } };  GET /api/tags → { models: [{ name }] }
//   Ollama only answers pages it allows: on poworr.github.io set OLLAMA_ORIGINS (the LaunchAgent io.powor.ollama does it on this Mac).
//   Chrome asks once to let the site reach this computer ("local network access").
// The model: the one you typed in settings (⌥,) → ollama model, or the first one Ollama has.
const OLLAMA = 'http://localhost:11434';
const aiSettings = () => { try { return JSON.parse(localStorage.getItem('po.wor:ai')) || {}; } catch (e) { return {}; } };
async function ollamaModels() {
  try {
    const answer = await fetch(OLLAMA + '/api/tags', { signal: AbortSignal.timeout(2000) });
    if (!answer.ok) return null;
    return (await answer.json()).models.map((m) => m.name);
  } catch (e) {
    return null;   // not running, or it doesn't allow this site
  }
}
const ollama = {
  name: 'Ollama',
  available: async () => !!(await ollamaModels()),
  async summarize(text, progress, avoid) {
    const model = await ollamaModel();
    const answer = await fetch(OLLAMA + '/api/chat', {
      method: 'POST',
      body: JSON.stringify({ model, stream: false, messages: [{ role: 'system', content: IDEA_PROMPT }, { role: 'user', content: ask(text, avoid) }],
        ...(avoid ? { options: { temperature: 1 } } : {}) })   // regenerate: more variety
    });
    if (!answer.ok) throw new Error('Ollama: ' + (await answer.text()).slice(0, 100));
    return (await answer.json()).message.content;
  },
  // format: the JSON schema the answer must fit; temperature 0: the same ideas sort the same way
  async ask(system, user, schema) {
    const model = await ollamaModel();
    const answer = await fetch(OLLAMA + '/api/chat', {
      method: 'POST',
      body: JSON.stringify({ model, stream: false, format: schema, options: { temperature: 0 },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })
    });
    if (!answer.ok) throw new Error('Ollama: ' + (await answer.text()).slice(0, 100));
    return (await answer.json()).message.content;
  }
};
// The model to use: the one you typed in settings (⌥,) → ollama model, or the first one Ollama has
async function ollamaModel() {
  const models = await ollamaModels();
  if (!models) throw new Error("Ollama isn't running (or doesn't allow this site: OLLAMA_ORIGINS)");
  const want = aiSettings().ollamaModel;
  const model = want ? models.find((m) => m === want || m === want + ':latest') : models[0];
  if (!model) throw new Error(want ? 'Ollama has no model called ' + want + ' (ollama pull ' + want + ')' : 'Ollama has no models yet (ollama pull gemma3)');
  return model;
}

// ===== A cloud model with your own key: js/cloud-ai.js fills this in (and puts it last in the order) =====
// The key is locked with a passphrase and stays in this browser; only used when Chrome's AI and Ollama can't run.
const cloud = {
  name: 'cloud AI',
  available: async () => false,
  summarize: async () => { throw new Error('the cloud AI needs a backend first'); }
};

window.ideaAI = {
  order: ['chrome', 'ollama'],
  providers: {
    chrome,
    ollama,
    cloud,
    // stand-in until a real model is here: the first words that aren't small words
    fake: {
      name: 'stand-in keywords',
      available: async () => true,
      summarize: async (text) => window.fakeKeywords(text)
    }
  }
};

// The model's answer → one short line of keywords
function cleanKeywords(answer) {
  return answer
    .replace(/<think>[\s\S]*?<\/think>/g, '')   // models that think out loud first
    .trim()
    .replace(/^\s*(keywords?|idea)\s*:\s*/i, '')
    .split('\n').map((l) => l.replace(/^\s*([-*•\d.)]+\s+)/, '').trim()).filter(Boolean).join(', ')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/[\s.!?;:,]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// text → keywords. Throws an Error with a message for people when no provider can do it.
async function summarizeToIdea(text, progress, avoid) {
  const why = [];   // why each one couldn't, for the message
  for (const id of ideaAI.order) {
    const p = ideaAI.providers[id];
    try {
      if (!(await p.available())) {
        why.push(id === 'ollama' ? "Ollama isn't running (or doesn't allow this site)" : p.name + " isn't on this device");
        continue;
      }
      const keywords = cleanKeywords(await p.summarize(text, progress, avoid));
      if (keywords) return keywords;
      why.push(p.name + ' gave no keywords');
    } catch (e) {
      why.push(e.message);
    }
  }
  throw new Error(why.join('; ') || 'no AI is set up on this device');
}

// ===== Themes for the ideas board =====

const THEME_PROMPT =
  'Sort the ideas from a personal notebook into themes, by what each idea is about.\n' +
  'Use 3–7 themes in all. A theme name is 1 or 2 simple lowercase words, like "travel" or "home projects".\n' +
  'Every idea gets exactly one theme. Return JSON only.';
const THEME_SCHEMA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: { n: { type: 'integer' }, theme: { type: 'string' } }, required: ['n', 'theme'] } } },
  required: ['items']
};

// The first provider that can answer in JSON (same order as Sum to idea)
async function askAI(system, user, schema, progress) {
  const why = [];
  for (const id of ideaAI.order) {
    const p = ideaAI.providers[id];
    if (!p.ask) continue;
    try {
      if (!(await p.available())) {
        why.push(id === 'ollama' ? "Ollama isn't running (or doesn't allow this site)" : p.name + " isn't on this device");
        continue;
      }
      return await p.ask(system, user, schema, progress);
    } catch (e) {
      why.push(e.message);
    }
  }
  throw new Error(why.join('; ') || 'no AI is set up on this device');
}

// ideas [{ id, keywords }] → Map(id → theme). themes: the names already on the board, to put ideas in when they fit.
// 40 ideas at a time, each round knowing the themes of the rounds before.
async function themeIdeas(ideas, themes = [], progress) {
  const out = new Map();
  const known = new Set(themes);
  for (let start = 0; start < ideas.length; start += 40) {
    const part = ideas.slice(start, start + 40);
    if (ideas.length > 40) progress?.('sorting ' + Math.min(start + 40, ideas.length) + ' / ' + ideas.length + '…');
    const user = (known.size ? 'Themes already used (keep using them when an idea fits; a new theme only when none fits): ' + [...known].join(', ') + '\n\n' : '') +
      'Ideas:\n' + part.map((idea, k) => (k + 1) + ': ' + idea.keywords).join('\n');
    let items;
    try { items = JSON.parse((await askAI(THEME_PROMPT, user, THEME_SCHEMA, progress)).replace(/^```(json)?|```$/g, '').trim()).items; } catch (e) {
      throw new Error(e instanceof SyntaxError ? "the AI's answer wasn't readable, try again" : e.message);
    }
    for (const it of items || []) {
      const idea = part[it.n - 1];
      const theme = String(it.theme || '').toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ');
      if (idea && theme && !out.has(idea.id)) { out.set(idea.id, theme); known.add(theme); }
    }
  }
  return out;
}

// settings (⌥,) → ollama model: which Ollama model to use (empty: the first one Ollama has).
// On the website, Ollama must allow it. On a Mac with the Ollama app, once in Terminal, then restart Ollama:
//   launchctl setenv OLLAMA_ORIGINS "https://poworr.github.io"
// (localhost and the Mac app are allowed already.)
{
  const row = document.getElementById('ollama-model');
  const label = () => { row.textContent = 'ollama model: ' + (aiSettings().ollamaModel || 'first installed'); };
  if (row) {
    label();
    row.addEventListener('click', (event) => {
      event.stopPropagation();
      const input = Object.assign(document.createElement('input'), { className: 'ollama-model-edit', value: aiSettings().ollamaModel || '', placeholder: 'like gemma3:4b (empty: first installed)', spellcheck: false });
      input.setAttribute('aria-label', 'ollama model');
      const done = (keep) => {
        if (keep) localStorage.setItem('po.wor:ai', JSON.stringify({ ...aiSettings(), ollamaModel: input.value.trim() }));
        input.replaceWith(row);
        label();
      };
      input.addEventListener('click', (e) => e.stopPropagation());
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); done(true); }
        else if (e.key === 'Escape') { e.preventDefault(); done(false); }
      });
      input.addEventListener('blur', () => { if (input.isConnected) done(true); });
      row.replaceWith(input);
      input.focus();
    });
  }
}
