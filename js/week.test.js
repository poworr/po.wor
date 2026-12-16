// node js/week.test.js: tasks that move between days, what was left undone, and times in a line (js/week.js)
const assert = require('assert');
const { taskLines, leftovers, takeOut, putIn, timeOf, withTime, letGo, letGoAll, mergeLines, findTime } = require('./week.js');

const day = '• song\n  • hook\n  × beat\n– idea\n• rent';
assert.deepStrictEqual(taskLines(day.split('\n'), 0), ['• song', '  • hook', '  × beat']);
assert.deepStrictEqual(taskLines(day.split('\n'), 4), ['• rent']);

assert.deepStrictEqual(takeOut(day, 4, '• rent', false), { text: '• song\n  • hook\n  × beat\n– idea', lines: ['• rent'] });
assert.deepStrictEqual(takeOut(day, 0, '• song', true), { text: '› song\n  › hook\n  × beat\n– idea\n• rent', lines: ['• song', '  • hook'] });   // done ones stay
assert.deepStrictEqual(takeOut(day, 0, '• song', false).lines, ['• song', '  • hook', '  × beat']);   // not a past day: all of it goes along
assert.deepStrictEqual(takeOut('new\n' + day, 4, '• rent', false).lines, ['• rent']);   // a line came in above: found by its text
assert.strictEqual(takeOut('× rent', 0, '• rent', false), null);                          // ticked meanwhile
assert.deepStrictEqual(takeOut('• a\n• a', 1, '• a', false), { text: '• a', lines: ['• a'] });   // the one that was picked
assert.deepStrictEqual(takeOut('× song\n  • hook', 1, '  • hook', true), { text: '× song\n  › hook', lines: ['• hook'] });   // on its own it isn't a sub-task any more
assert.deepStrictEqual(takeOut('○ 18:00 call', 0, '○ 18:00 call', true), { text: '› 18:00 call', lines: ['○ 18:00 call'] });

assert.strictEqual(putIn('', ['• rent']), '• rent');
assert.strictEqual(putIn('• a\n\n', ['• rent', '  • b']), '• a\n• rent\n  • b');

const days = { '2026-12-14': '• too old', '2026-12-15': '• a\n× b\n› c\n• ~~d~~\n○ e', '2026-12-16': '• f', '2026-12-17': '• today', '2026-12-18': '• later' };
assert.deepStrictEqual(leftovers(days, '2026-12-17').map((l) => l.page + ' ' + l.lines[0]), ['2026-12-16 • f', '2026-12-15 • a']);
assert.deepStrictEqual(leftovers({ '2026-12-16': '× song\n  • hook' }, '2026-12-17').map((l) => [l.i, l.lines]), [[1, ['• hook']]]);   // a sub-task left under a done one
assert.deepStrictEqual(leftovers({ '2026-12-16': day }, '2026-12-17').map((l) => l.lines), [['• song', '  • hook'], ['• rent']]);

for (const [line, t] of [['○ 18:00 call', 1080], ['○ call mum 6pm', 1080], ['• dentist 10:30', 630], ['○ 9.30am yoga', 570], ['○ 14:00-15:30 class', 840],
  ['• 12am', 0], ['• 12:15 pm lunch', 735], ['○ 18時 会議', 1080], ['○ 9時半 電話', 570], ['• gym 7:30', 450], ['○ dinner 6-8pm', 1080], ['• buy 3 eggs', null], ['• pay 43500', null], ['• 25:00', null], ['• version 4.30', null],
  ['• 1:100 scale', null], ['• rent 12:3', null]]) assert.strictEqual(timeOf(line), t, line);
assert.strictEqual(withTime('• gym', 1080), '• 18:00 gym');
assert.strictEqual(withTime('○ call mum 6pm', 570), '○ 09:30 call mum');
assert.strictEqual(withTime('• 18:00 gym ***', null), '• gym ***');
assert.strictEqual(withTime('○ 14:00-15:30 class', 600), '○ 10:00-11:30 class');   // as long as it was
assert.strictEqual(withTime('  • hook', 480), '  • 08:00 hook');

// only a time on its own, right after the bullet or at the very end, is the line's time: the rest is words
for (const line of ['• **18:00** gym', '○ [[meeting 10:30]]', '• read https://x.com/a/10:30/b', '○ meet at 10:30 with ana', '• call 18:00!']) {
  assert.strictEqual(timeOf(line), null, line);
  assert.strictEqual(withTime(line, 1140), line.slice(0, 2) + '19:00 ' + line.slice(2));
}
assert.deepStrictEqual(findTime('○ dinner 6pm-8pm').end, 1200);
assert.strictEqual(withTime('○ dinner 6pm-8pm', 1140), '○ 19:00-21:00 dinner');
assert.strictEqual(withTime('○ dinner 6-8pm', 1140), '○ 19:00-21:00 dinner');
for (const [text, start, end] of [['10-2pm', 600, 840], ['11-1pm', 660, 780], ['11-12pm', 660, 720], ['12-1pm', 720, 780], ['6-8pm', 1080, 1200], ['9-11am', 540, 660]]) {
  const t = findTime('• ' + text + ' work');
  assert.deepStrictEqual([t.start, t.end], [start, end], text);
}
assert.strictEqual(withTime('○ 22:00-02:00 party', 1200), '○ 20:00 party');   // past midnight: no length to keep, nothing left behind
assert.strictEqual(withTime('• 14:00 study', 840, 960), '• 14:00-16:00 study');   // stretched
assert.strictEqual(withTime('• 14:00-16:00 study ***', 870, 960), '• 14:30-16:00 study ***');
assert.strictEqual(withTime('• gym 7:30 **', null), '• gym **');

// planning a past task: what's done or already moved stays, with what hangs under it
assert.deepStrictEqual(takeOut('• song\n  › hook\n  × beat\n    • kick\n  • mix\n    – loud', 0, '• song', true).lines, ['• song', '  • mix', '    – loud']);
assert.strictEqual(letGoAll('• song\n  • hook\n  × beat\n• rent', 0, '• song'), '• ~~song~~\n  • ~~hook~~\n  × beat\n• rent');
assert.strictEqual(letGoAll('× a', 0, '• a'), null);
assert.strictEqual(letGoAll('gym\n• rent', 0, 'gym'), '• ~~gym~~\n• rent');   // a tray line without a bullet
assert.strictEqual(letGo('• ~~a~~'), '• ~~a~~');

// a list you're typing on, changed elsewhere meanwhile: both sides' lines stay, and so does the line you're on
const M = (mine, base, theirs, at = -1) => { const m = mergeLines(mine.split('|'), base.split('|'), theirs.split('|'), at); return [m.lines.join('|'), m.at]; };
assert.deepStrictEqual(M('a|bc', 'a|b', 'a|b|new', 1), ['a|bc|new', 1]);
assert.deepStrictEqual(M('a|b|cc', 'a|b|c', 'b|c', 2), ['b|cc', 1]);              // they took a away
assert.deepStrictEqual(M('a|bx', 'a|b', 'a', 1), ['a|bx', 1]);                    // they took the one you're changing: yours stays
assert.deepStrictEqual(M('a|b', 'a|b', 'a', 1), ['a|b', 1]);                      // or only standing on
assert.deepStrictEqual(M('a|a|x', 'a|a', 'a', 2), ['a|x', 1]);                    // one of two the same
assert.deepStrictEqual(M('x', '', 'new', 0), ['x|new', 0]);
assert.deepStrictEqual(M('a|b', 'a|b', '× a|b', 1), ['b|× a', 0]);

assert.strictEqual(letGo('• rent **'), '• ~~rent~~ **');
assert.deepStrictEqual(leftovers({ '2026-12-16': letGo('• rent') }, '2026-12-17'), []);
// the goals page: new lines come where they were put, also under a heading you're changing
const inPlace = (mine, base, theirs, at) => { const m = mergeLines(mine.split('|'), base.split('|'), theirs.split('|'), at, true); return m.lines.join('|') + ' @' + m.at; };
assert.strictEqual(inPlace('# music||# run now', '# music||# run', '# music|• hum|• sing||# run', 2), '# music|• hum|• sing||# run now @4');
assert.strictEqual(inPlace('# music now||# run', '# music||# run', '# music|• hum||# run', 0), '# music now|• hum||# run @0');
assert.strictEqual(inPlace('# music|• mine||# run', '# music||# run', '# music||# run|• 5k||# read', 1), '# music|• mine||# run|• 5k||# read @1');

console.log('week: ok');
