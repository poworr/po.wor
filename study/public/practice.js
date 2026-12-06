// practice.js: the Lessons and Test tabs. Run and Check print in the terminal panel (app.js).
//
// Lessons come from data/lessons.json. Each lesson is one block like this:
//   { "id": "python-1", "lang": "python", "level": "Beginner", "title": "Say hello",
//     "task": "Print Hello, world!", "solution": "print(\"Hello, world!\")",
//     "expected": "Hello, world!", "remember": "a tip for remembering it (optional)",
//     "walkthrough": "how the solution works, line by line, then a common mistake",
//     "shortcut": "what to type in VS Code to get the code fast (optional)",
//     "learn": ["python-core-1"],   the syntax cards shown first, under "1. Learn"
//     "useIt": "where you'll use this in real code",
//     "challenge": { "task": "…", "setup": "…", "solution": "…", "expected": "…" (or "mustInclude"),
//                    "hints": ["…", "…"] } }
// The lesson's own task, solution and walkthrough are the worked example under "1. Learn".
// "challenge" is "2. Your turn": the same idea in a new situation. The code box starts with only
// its setup (data, #include …), and the hints nudge without giving the code.
// "expected" is what your code must print. HTML, CSS, Terminal, Homebrew and Git can't be
// checked by output, so they use "mustInclude": the pieces your code must contain.

let lessons = [];
let lessonId = null;      // the lesson that is open
const drafts = {};        // what you typed in each lesson, so switching doesn't lose it

const lessonsReady = fetch('api/lessons').then((r) => r.json()).then((data) => { lessons = data; });   // app.js waits for it

// Lessons you solved, remembered in this browser.
// If storage is blocked (a private window), the ✓ marks just aren't kept: nothing else breaks.
let solved = [];
try { solved = JSON.parse(localStorage.getItem('study-solved')) || []; } catch (e) {}
function saveSolved() {
  try { localStorage.setItem('study-solved', JSON.stringify(solved)); } catch (e) {}
}

// C and C++ start with the part every program needs
const STARTERS = {
  c: '#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n',
  cpp: '#include <iostream>\n\nint main() {\n    \n    return 0;\n}\n'
};

// ===== Lessons =====

const LEVELS = ['Beginner', 'Core', 'Intermediate', 'Advanced', 'Master'];   // the path: lessons go in this order
let filterLang = null;    // the language the filters were set for (they reset when it changes)
let hintsShown = 0;       // how many hints of the open lesson you've seen

// The part you do yourself: the challenge (a lesson without one uses its own task)
const turn = (lesson) => lesson.challenge || lesson;

// The lessons of the language you're learning, in path order, then only the ones the filters let through
const languageLessons = () => lessons.filter((l) => l.lang === current)
  .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
function shownLessons() {
  const search = $('lesson-search').value.trim().toLowerCase();
  const level = $('lesson-level-pick').value;
  const status = $('lesson-status').value;
  return languageLessons().filter((l) =>
    (!level || l.level === level) &&
    (status !== 'done' || solved.includes(l.id)) &&
    (status !== 'todo' || !solved.includes(l.id)) &&
    (l.title + ' ' + l.task).toLowerCase().includes(search));
}

// A new language: empty filters, and only the levels it has
function resetLessonFilters() {
  filterLang = current;
  $('lesson-search').value = '';
  $('lesson-status').value = '';
  const levels = LEVELS.filter((level) => languageLessons().some((l) => l.level === level));
  $('lesson-level-pick').innerHTML = '<option value="">Every level</option>' +
    levels.map((level) => '<option>' + level + '</option>').join('');
}

function renderLessons() {
  if (filterLang !== current) resetLessonFilters();
  const all = languageLessons();
  const list = shownLessons();
  if (!list.some((l) => l.id === lessonId)) {
    lessonId = (list.find((l) => !solved.includes(l.id)) || list[0] || {}).id;   // first unsolved one
  }
  fillLessonPick(list);

  const lesson = list.find((l) => l.id === lessonId);
  $('lesson-find').hidden = all.length === 0;
  $('lesson-bar').hidden = $('lesson-card').hidden = !lesson;
  $('lesson-none').hidden = !!lesson;
  $('lesson-none').textContent = all.length ? 'No lessons match. Change the filters above.'
                                            : 'No lessons for this one yet. Its syntax is in Cards.';
  if (!lesson) return;
  $('lesson-level').textContent = 'Lesson ' + (all.indexOf(lesson) + 1) + ' of ' + all.length + ' · ' + lesson.level;
  $('lesson-title').textContent = lesson.title;
  const t = turn(lesson);
  fillLearn(lesson);
  $('lesson-example').hidden = !lesson.challenge;   // the lesson's own task, solved, as the example
  $('lesson-example-task').textContent = lesson.task;
  $('lesson-example-code').textContent = lesson.solution;
  $('lesson-walkthrough').textContent = lesson.walkthrough || '';
  $('lesson-full').hidden = !lesson.full;   // a bigger version to run in a real Terminal (Terminal-art lessons)
  if (lesson.full) {
    $('lesson-full-how').textContent = 'Save this as ' + lesson.full.file + ', then run: ' + lesson.full.command + '  (Ctrl+C stops it)';
    $('lesson-full-code').textContent = lesson.full.code;
  }
  $('lesson-turn-title').textContent = (lesson.learn ? '2' : '1') + '. Your turn';
  $('lesson-explain-title').textContent = (lesson.learn ? '3' : '2') + '. Where you\'ll use it';
  $('lesson-task').textContent = t.task;
  $('lesson-goal').hidden = t.expected === undefined;
  $('lesson-expected').textContent = t.expected || '';
  $('lesson-remember').textContent = lesson.remember ? 'Remember: ' + lesson.remember : '';
  $('lesson-remember').hidden = !lesson.remember;
  $('lesson-shortcut').textContent = lesson.shortcut ? 'Shortcut in VS Code: ' + lesson.shortcut : '';
  $('lesson-shortcut').hidden = !lesson.shortcut;
  setEditorLanguage($('lesson-code'), lesson.lang);   // in editor.js
  $('lesson-code').value = drafts[lesson.id] !== undefined ? drafts[lesson.id] : t.setup || STARTERS[lesson.lang] || '';
  markError($('lesson-code'), null);                  // a new lesson: no red line from the last one
  $('lesson-solution').textContent = t.solution;
  $('lesson-solution').hidden = true;
  $('lesson-use').textContent = lesson.useIt || '';
  $('lesson-explain').hidden = true;
  hintsShown = 0;
  showHints();
  $('lesson-result').textContent = '';
  $('lesson-preview').hidden = lesson.lang !== 'html' && lesson.lang !== 'css';
  $('lesson-preview').srcdoc = framePage('');   // empty, in the app's colours (framePage is in app.js)
}

// "1. Learn": the syntax cards this lesson uses (from the Cards tab), then the worked example
function fillLearn(lesson) {
  $('lesson-learn-step').hidden = !lesson.learn;
  $('lesson-learn').innerHTML = '';
  for (const id of lesson.learn || []) {
    const item = langs.flatMap((l) => l.items).find((i) => i.id === id);
    if (!item) continue;
    const box = document.createElement('div');
    box.className = 'learn-card';
    const code = document.createElement('pre');
    code.className = 'code-block';
    code.textContent = item.syntax;
    if (item.what) {   // a card in plain words (see makeCard in app.js)
      const what = document.createElement('p');
      what.className = 'what';
      what.textContent = item.what;
      box.append(what, code);
      if (item.result) {
        const result = document.createElement('p');
        result.className = 'muted';
        result.style.whiteSpace = 'pre-line';   // keep line breaks in results that print several lines
        result.textContent = '→ ' + item.result;
        box.append(result);
      }
      box.append(partsList(item));
    } else {
      const explain = document.createElement('p');
      explain.textContent = item.explain;
      box.append(code, explain);
    }
    if (item.remember) {
      const remember = document.createElement('p');
      remember.className = 'muted';
      remember.textContent = 'Remember: ' + item.remember;
      box.appendChild(remember);
    }
    $('lesson-learn').appendChild(box);
  }
}

// Hints: one more each time you press Hint. When they're all out, the button goes.
function showHints() {
  const hints = turn(openLesson()).hints || [];
  $('lesson-hints').innerHTML = '';
  for (const hint of hints.slice(0, hintsShown)) {
    const li = document.createElement('li');
    li.textContent = hint;
    $('lesson-hints').appendChild(li);
  }
  $('lesson-hint').hidden = hintsShown >= hints.length;
  $('lesson-hint').textContent = 'Hint ' + (hintsShown + 1) + ' of ' + hints.length;
}
$('lesson-hint').addEventListener('click', () => { hintsShown++; showHints(); });

// The lesson menu: "1. Say hello ✓" (its number in the language), and how many are done
function fillLessonPick(list) {
  const all = languageLessons();
  $('lesson-pick').innerHTML = '';
  for (const l of list) {
    const option = document.createElement('option');
    option.value = l.id;
    option.textContent = (all.indexOf(l) + 1) + '. ' + l.title + (solved.includes(l.id) ? ' ✓' : '');
    $('lesson-pick').appendChild(option);
  }
  $('lesson-pick').value = lessonId;
  const done = all.filter((l) => solved.includes(l.id)).length;
  $('lesson-progress').textContent = all.length ? done + ' of ' + all.length + ' done' : '';
  $('lesson-next').hidden = $('lesson-done-next').hidden = !nextLesson();   // the last one: no Next
}
// The lesson after the open one, among the ones the filters show
function nextLesson() {
  const list = shownLessons();
  return list[list.findIndex((l) => l.id === lessonId) + 1];
}
$('lesson-pick').addEventListener('change', () => { lessonId = $('lesson-pick').value; renderLessons(); });
function goNext() {
  lessonId = nextLesson().id;
  renderLessons();
  $('lessons').scrollIntoView();   // back to the top of the new lesson
}
$('lesson-next').addEventListener('click', goNext);
$('lesson-done-next').addEventListener('click', goNext);
// "Find a lesson" shows the filters. Hiding them empties them, so you're back on the whole path.
$('lesson-find').addEventListener('click', () => {
  const open = $('lesson-filters').hidden;
  $('lesson-filters').hidden = !open;
  $('lesson-find').setAttribute('aria-pressed', open);
  if (open) $('lesson-search').focus();
  else { resetLessonFilters(); renderLessons(); }
});
$('lesson-search').addEventListener('input', renderLessons);
$('lesson-level-pick').addEventListener('change', renderLessons);
$('lesson-status').addEventListener('change', renderLessons);

function openLesson() {
  return lessons.find((l) => l.id === lessonId);
}

// Terminal, Homebrew and Git: each line goes through the practice terminal (terminal.js)
function runCommands(code) {
  showPanel(true);
  return code.split('\n').filter((line) => line.trim()).map((line) => {
    print(prompt() + ' ' + line, 'cmd');
    const result = runCommand(line);
    if (result) print(result);
    return result;
  }).join('\n');
}

// Run the code. Gives back { output, error }: what it printed, and the error if it stopped with one.
async function runLesson() {
  const lesson = openLesson();
  const code = $('lesson-code').value;

  if (lesson.lang === 'html') {
    $('lesson-preview').srcdoc = framePage(code);
  } else if (lesson.lang === 'css') {
    $('lesson-preview').srcdoc = framePage(CSS_SAMPLE) + '<style>' + code + '</style>';   // CSS_SAMPLE is in app.js
  } else if (langs.find((l) => l.id === lesson.lang).runs === 'terminal') {
    return { output: runCommands(code), error: null };
  } else if (lesson.lang === 'arduino') {
    showPanel(true);
    print('Arduino code runs on the board, not here. Check looks for the pieces.', 'muted');
  } else {
    return runInTerminal(lesson.lang, code, $('lesson-code'));   // in app.js
  }
  return { output: '', error: null };
}

// Compare ignoring spaces at the ends of lines
const tidy = (text) => text.split('\n').map((line) => line.trimEnd()).join('\n').trim();
// Compare ignoring all spaces and upper/lower case
const squash = (text) => text.toLowerCase().replace(/\s+/g, '');

// Not the same output: say which line is different, then what it should print
function showDifference(expected, output) {
  const want = tidy(expected).split('\n');
  const got = tidy(output).split('\n');
  let i = 0;
  while (i < want.length && want[i] === got[i]) i++;
  print('✗ Not yet. Line ' + (i + 1) + ' of the output is different:', 'error');
  print('    it should be:  ' + (i < want.length ? want[i] : '(nothing more)'), 'error');
  print('    yours is:      ' + (i < got.length ? got[i] : '(nothing)'), 'error');
  print('It should print:', 'muted');
  print(tidy(expected));
}

async function checkLesson() {
  const lesson = openLesson();
  const t = turn(lesson);
  $('lesson-result').textContent = 'Checking…';
  const { output, error } = await runLesson();
  let right;

  if (error) {
    right = false;
  } else if (t.expected !== undefined) {
    right = tidy(output) === tidy(t.expected);
    if (!right) showDifference(t.expected, output);
  } else {
    const missing = t.mustInclude.filter((piece) => !squash($('lesson-code').value).includes(squash(piece)));
    right = missing.length === 0;
    showPanel(true);
    if (!right) print('✗ Still missing: ' + missing.join('   '), 'error');
  }

  if (right) print('✓ Correct!', 'ok');
  $('lesson-result').textContent = right ? '✓ Correct!' : error ? '✗ There is an error' + (error.line ? ' on line ' + error.line : '') + '.' : 'Not yet: see the terminal.';
  if (right) $('lesson-explain').hidden = !lesson.useIt;   // now see where it's used
  if (right && !solved.includes(lesson.id)) {
    solved.push(lesson.id);
    saveSolved();
    // the menu gets its ✓ (and keeps this lesson in it, even when "To do" is picked)
    const shown = shownLessons();
    fillLessonPick(languageLessons().filter((l) => shown.includes(l) || l.id === lesson.id));
  }
}

$('lesson-code').addEventListener('input', () => { drafts[lessonId] = $('lesson-code').value; });
// Run (not Check): a fresh start, so an old "Not yet" doesn't stay under the buttons
function runLessonFresh() {
  $('lesson-result').textContent = '';
  runLesson();
}
$('lesson-run').addEventListener('click', runLessonFresh);
$('lesson-check').addEventListener('click', checkLesson);
$('lesson-show').addEventListener('click', () => {
  const show = $('lesson-solution').hidden;
  $('lesson-solution').hidden = !show;
  $('lesson-explain').hidden = !show || !openLesson().useIt;   // the solution comes with where it's used
});
codeKeys($('lesson-code'), runLessonFresh);   // codeKeys is in app.js

// ===== Test: 10 random syntax cards of this language. Write each from memory. =====
// Where the code can run on the Mac, the card's own code is run first: what it prints is the goal,
// and Check runs yours and compares. Where it can't run (HTML, CSS, Terminal, a piece of a program),
// Check compares your code with the card, and if they differ you see the answer and say if you knew it.

const SERVER_LANGS = ['python', 'node', 'javascript', 'c', 'cpp', 'swift', 'hardware'];
const CHANGES_EACH_RUN = /app\.run\(|random|Date\.now|new Date|date\.today|datetime|time\.time|uuid|perf_counter|input\(/;

let test = { items: [], index: 0, missed: [] };
let question = { expected: null, done: false, ready: true };   // the open question: its goal output, answered?, ready?

function startTest() {
  const cards = [...langs.find((l) => l.id === current).items];   // every card of the language you're learning
  const shuffled = cards.sort(() => Math.random() - 0.5);
  test = { items: shuffled.slice(0, 10), index: 0, missed: [] };
  showQuestion();
}

async function showQuestion() {
  const done = test.index >= test.items.length;
  $('test-done').hidden = !done;
  $('test-ask').hidden = done;
  $('test-check').hidden = true;
  $('test-answer').hidden = done;
  $('test-category').hidden = done;
  $('test-question').hidden = done;
  $('test-goal').hidden = true;
  $('test-result').textContent = '';

  if (done) {
    const right = test.items.length - test.missed.length;
    $('test-progress').textContent = '';
    $('test-score').textContent = 'You got ' + right + ' of ' + test.items.length + '.' +
      (test.missed.length ? ' Look again at: ' + test.missed.map((i) => i.category).join(', ') + '.' : ' Perfect!');
    return;
  }

  const item = test.items[test.index];
  question = { expected: null, done: false, ready: false };
  $('test-progress').textContent = 'Question ' + (test.index + 1) + ' of ' + test.items.length;
  $('test-category').textContent = item.category;
  $('test-question').textContent = item.what || item.explain;
  $('test-answer').value = '';
  $('test-answer').focus();

  // Can it be checked by running? Run the card's own code: what it prints is the goal.
  if (SERVER_LANGS.includes(current) && !CHANGES_EACH_RUN.test(item.syntax)) {
    $('test-result').textContent = 'Getting the question ready…';
    const asked = item;
    const { output, ok } = await runOnServer(current, item.syntax);   // in app.js
    if (test.items[test.index] !== asked) return;   // you already moved on
    $('test-result').textContent = '';
    if (ok && output.trim() && output !== '(no output)') {
      question.expected = output;
      $('test-expected').textContent = tidy(output);
      $('test-goal').hidden = false;
    }
  }
  question.ready = true;
}

// Run your answer, like a lesson
async function runAnswer() {
  const code = $('test-answer').value;
  if (SERVER_LANGS.includes(current)) return runInTerminal(current, code, null);   // in app.js
  if (langs.find((l) => l.id === current).runs === 'terminal') return { output: runCommands(code), error: null };
  showPanel(true);
  print('This one can\'t run here. Check compares your code with the answer.', 'muted');
  return { output: '', error: null };
}

async function checkAnswer() {
  if (question.done || !question.ready) return;
  const item = test.items[test.index];
  if (question.expected) {
    $('test-result').textContent = 'Checking…';
    const { output, error } = await runAnswer();
    if (error) {
      $('test-result').textContent = '✗ There is an error' + (error.line ? ' on line ' + error.line : '') + '.';
    } else if (tidy(output) === tidy(question.expected)) {
      print('✓ Correct!', 'ok');
      finishQuestion(true);
    } else {
      showDifference(question.expected, output);
      $('test-result').textContent = 'Not yet: see the terminal. Try again, or Show answer.';
    }
    return;
  }
  // Can't run it: the same code as the card (spaces and capitals don't count) is right
  if (squash($('test-answer').value) === squash(item.syntax)) finishQuestion(true);
  else revealAnswer();
}

// Right, or you gave up: show the card's answer and the way to the next question
function finishQuestion(right) {
  question.done = true;
  if (!right) test.missed.push(test.items[test.index]);
  $('test-result').textContent = right ? '✓ Correct!' : '';
  showAnswer(false);
}

// The answer, with or without "Was yours the same?" (only when it couldn't be checked)
function showAnswer(askToGrade) {
  const item = test.items[test.index];
  $('test-solution').textContent = item.syntax;
  $('test-remember').textContent = item.remember ? 'Remember: ' + item.remember : '';
  $('test-remember').hidden = !item.remember;
  $('test-ask').hidden = askToGrade;
  $('test-check').hidden = false;
  $('test-grade').hidden = !askToGrade;
  $('test-next-bar').hidden = askToGrade;
}

function revealAnswer() {
  if (question.done || !question.ready) return;
  if (question.expected) finishQuestion(false);   // it could be checked: showing the answer means not this time
  else { $('test-result').textContent = ''; showAnswer(true); }
}

function nextQuestion(gotIt) {
  if (!question.done && !gotIt) test.missed.push(test.items[test.index]);
  test.index++;
  showQuestion();
}

$('test-run').addEventListener('click', runAnswer);
$('test-check-answer').addEventListener('click', checkAnswer);
$('test-reveal').addEventListener('click', revealAnswer);
$('test-right').addEventListener('click', () => nextQuestion(true));
$('test-wrong').addEventListener('click', () => nextQuestion(false));
$('test-next').addEventListener('click', () => nextQuestion(true));
$('test-again').addEventListener('click', startTest);
codeKeys($('test-answer'), runAnswer);   // ⌘↵ runs it
