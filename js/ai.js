// ai.js: turn a note into short keywords, for "Sum to idea" (js/ideas.js).
// One function, summarizeToIdea(text) → keywords, in front of the providers below.
// It tries them in order and uses the first that can run here.
// A provider: { name, available() → true/false, summarize(text, progress) → the model's answer }
//   progress(message): shown on the button while it works (like the model downloading)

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
const downloading = (progress) => (m) => m.addEventListener('downloadprogress', (e) => progress?.('downloading the AI model ' + Math.round(e.loaded * 100) + '%'));

const chrome = {
  name: "Chrome's built-in AI",
  available: async () => !!(await chromeApi()),
  async summarize(text, progress) {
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
      try { return await session.prompt(text); } finally { session.destroy?.(); }
    }
    const summarizer = await self.Summarizer.create({ type: 'headline', format: 'plain-text', length: 'short', sharedContext: IDEA_PROMPT, monitor: downloading(progress) });
    try { return await summarizer.summarize(text, { context: IDEA_PROMPT }); } finally { summarizer.destroy?.(); }
  }
};

window.ideaAI = {
  order: ['chrome'],
  providers: {
    chrome,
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
    .replace(/^\s*(keywords?|idea)\s*:\s*/i, '')
    .split('\n').map((l) => l.replace(/^\s*([-*•\d.)]+\s+)/, '').trim()).filter(Boolean).join(', ')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/[\s.!?;:,]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// text → keywords. Throws an Error with a message for people when no provider can do it.
async function summarizeToIdea(text, progress) {
  let last = null;
  for (const id of ideaAI.order) {
    const p = ideaAI.providers[id];
    try {
      if (!(await p.available())) { last = last || new Error(p.name + " isn't on this device"); continue; }
      const keywords = cleanKeywords(await p.summarize(text, progress));
      if (keywords) return keywords;
      last = new Error(p.name + ' gave no keywords');
    } catch (e) {
      last = e;
    }
  }
  throw last || new Error('no AI is set up on this device');
}
