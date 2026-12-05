// editor.js: turns the Scratch and Lesson code boxes into Monaco, the editor inside VS Code.
// You get Emmet (type ul>li*3 or ! then Tab), auto-closing tags and brackets, suggestions,
// colours and line numbers. The Test box stays plain, so you still type from memory there.
//
// The rest of the app keeps using the <textarea>: box.value still reads and writes the code,
// because below we make .value talk to the editor. If Monaco can't load, the plain box still works.

// Our language ids → Monaco's language ids
const MONACO_LANGS = {
  html: 'html', css: 'css', javascript: 'javascript', node: 'javascript',
  python: 'python', c: 'c', cpp: 'cpp', terminal: 'shell', homebrew: 'shell', git: 'shell',
  hardware: 'javascript', swift: 'swift', arduino: 'cpp'
};

// app.js and practice.js call this when the language changes
function setEditorLanguage(box, langId) {
  box.dataset.lang = langId;   // remembered, in case the editor isn't ready yet
  if (box.editor) monaco.editor.setModelLanguage(box.editor.getModel(), MONACO_LANGS[langId] || 'plaintext');
}

// Light or dark, like the Mac
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const themeName = () => (dark.matches ? 'vs-dark' : 'vs');

// Swap one <textarea> for an editor. run is what ⌘↵ does.
function makeEditor(box, run) {
  const holder = document.createElement('div');
  holder.className = 'monaco-box';
  box.after(holder);
  box.style.display = 'none';   // the old box stays, hidden

  const editor = monaco.editor.create(holder, {
    value: box.value,
    language: MONACO_LANGS[box.dataset.lang] || 'plaintext',
    theme: themeName(),
    fontFamily: 'Menlo, Monaco, monospace',
    fontSize: 13,
    tabSize: 2,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    wordWrap: 'on',
    automaticLayout: true   // follows the box when it is resized or shown
  });
  box.editor = editor;

  // box.value now reads and writes the editor
  Object.defineProperty(box, 'value', {
    get: () => editor.getValue(),
    set: (text) => editor.setValue(text)
  });
  box.focus = () => editor.focus();

  // Typing still fires 'input' on the box (practice.js saves drafts with it)
  editor.onDidChangeModelContent((event) => {
    box.dispatchEvent(new Event('input'));
    closeTag(editor, event);
    if (box.errorLine) markError(box, null);   // you're fixing it: the red goes away
  });

  // ⌘↵ (Ctrl+Enter) runs, like before
  // (an action, so it wins over Monaco's own ⌘↵ "insert line below"; it is also in the F1 list)
  editor.addAction({
    id: 'run-code',
    label: 'Run code',
    keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, monaco.KeyMod.WinCtrl | monaco.KeyCode.Enter],
    run: () => run()
  });
}

// After a run that stopped with an error: the line turns red, with a squiggle and the message
// when you point at it (like VS Code). error is { line, message }, or null to take it away.
// A plain box (the Test box) has no line numbers, so there the terminal says which line.
function markError(box, error) {
  if (!box.editor) return;
  const editor = box.editor;
  const line = error && error.line && error.line <= editor.getModel().getLineCount() ? error.line : null;
  monaco.editor.setModelMarkers(editor.getModel(), 'run', line ? [{
    startLineNumber: line, endLineNumber: line, startColumn: 1,
    endColumn: editor.getModel().getLineMaxColumn(line),
    message: error.message, severity: monaco.MarkerSeverity.Error
  }] : []);
  box.errorDecorations = editor.deltaDecorations(box.errorDecorations || [], line ? [{
    range: new monaco.Range(line, 1, line, 1), options: { isWholeLine: true, className: 'error-line' }
  }] : []);
  box.errorLine = line;
  if (line) editor.revealLineInCenterIfOutsideViewport(line);
}

// HTML: when you type the > of <p>, add </p> after the cursor (VS Code does this too).
// Not for void elements like <img>, which have no closing tag.
const VOID = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'];
function closeTag(editor, event) {
  const model = editor.getModel();
  if (model.getLanguageId() !== 'html' || event.isUndoing || event.isRedoing) return;
  const change = event.changes[0];
  if (event.changes.length !== 1 || change.text !== '>') return;   // only when you typed a >
  const line = change.range.startLineNumber;
  const end = change.range.startColumn + 1;                        // just after the >
  const before = model.getLineContent(line).slice(0, end - 1);
  const tag = before.match(/<([a-zA-Z][\w-]*)(?:\s[^<>]*)?>$/);   // <tag ...> right before the cursor
  if (!tag || VOID.includes(tag[1].toLowerCase()) || before.endsWith('/>')) return;
  // Wait until Monaco has finished typing the >, then add the closing tag
  queueMicrotask(() => {
    editor.executeEdits('close-tag', [{ range: new monaco.Range(line, end, line, end), text: '</' + tag[1] + '>' }]);
    editor.setPosition({ lineNumber: line, column: end });        // the cursor stays between the tags
  });
}

// Load Monaco (with Emmet) once app.js and practice.js have loaded (they come after this file).
// On the Mac, server.js serves them from node_modules at /vs and /emmet. With no server
// (the website), they come from a CDN, the same versions as package.json.
// If they can't load, the plain boxes stay and still work.
const CDN = 'https://cdn.jsdelivr.net/npm/';
const VS = HAS_SERVER ? '/vs' : CDN + 'monaco-editor@0.58.0/min/vs';               // HAS_SERVER is in static.js
const EMMET = HAS_SERVER ? '/emmet/emmet-monaco.min.js' : CDN + 'emmet-monaco-es@5.7.0/dist/emmet-monaco.min.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadScript(EMMET);
    await loadScript(VS + '/loader.js');
  } catch (e) {
    return;   // no editor: the plain boxes stay
  }
  require.config({ paths: { vs: VS } });
  require(['vs/editor/editor.main'], () => {
    emmetMonaco.emmetHTML(monaco, ['html']);   // Emmet in HTML…
    emmetMonaco.emmetCSS(monaco, ['css']);     // …and in CSS
    makeEditor($('code'), runCode);
    makeEditor($('lesson-code'), runLessonFresh);
    dark.addEventListener('change', () => monaco.editor.setTheme(themeName()));
  });
});
