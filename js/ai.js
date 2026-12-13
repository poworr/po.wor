// ai.js: turn a note into short keywords, for "Sum to idea" (js/ideas.js).
// One function, summarizeToIdea(text) → keywords, in front of the providers below.
// It tries them in order and uses the first that can run here.

const IDEA_PROMPT =
  'Turn the following personal note into one idea written as 3–7 simple keywords.\n' +
  "Keep the writer's meaning and words. No full sentences, no punctuation at the end, nothing added.\n" +
  'Return only the keywords.';

window.ideaAI = {
  order: ['fake'],
  providers: {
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
async function summarizeToIdea(text) {
  let last = null;
  for (const id of ideaAI.order) {
    const p = ideaAI.providers[id];
    try {
      if (!(await p.available())) continue;
      const keywords = cleanKeywords(await p.summarize(text));
      if (keywords) return keywords;
      last = new Error(p.name + ' gave no keywords');
    } catch (e) {
      last = e;
    }
  }
  throw last || new Error('no AI is set up on this device');
}
