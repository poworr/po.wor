// node js/apple.test.js: what the Apple sync changes on either side (js/apple.js plan). No Apple, no page: only data
const assert = require('assert');
const { plan, readLine, lineOf } = require('./apple.js');
const T = '2026-12-16', TOMORROW = '2026-12-17', NOW = 1000000;
const ev = (o = {}) => ({ key: 'e1', id: 'e1', list: 'L', kind: 'event', title: 'dentist', day: T, start: 600, end: 660, done: false, locked: false, changed: 0, ...o });
const task = (o = {}) => ({ key: 't1', id: 't1', list: 'R', kind: 'task', title: 'call mum', day: T, start: null, end: null, done: false, locked: false, changed: 0, ...o });
const go = (o) => plan({ links: [], pages: {}, stamps: {}, today: T, now: NOW, ...o, got: { items: o.items || [], lists: o.lists || ['L', 'R'], ticked: o.ticked || [] } });
const linked = (item, o = {}) => ({ day: item.day, line: lineOf(item), item, wrote: 0, ...o });
const nothing = (out) => { assert.deepStrictEqual(out.pages, {}); assert.deepStrictEqual(out.writes, []); };

// a line
assert.deepStrictEqual(readLine('• 18:00 call ◯⟦mum⟧ **now** ***'), { kind: 'task', title: 'call mum now', start: 1080, end: null, done: false });
assert.deepStrictEqual(readLine('○ dinner 6-8pm'), { kind: 'event', title: 'dinner', start: 1080, end: 1200, done: false });
for (const line of ['– note', '  • sub', '• ~~no~~', '› moved', '• ', '◯ idea', '○ n̶o̶']) assert.strictEqual(readLine(line), null, line);
assert.strictEqual(lineOf(ev()), '○ 10:00-11:00 dentist');
for (const title of ['18:00', '**', '~~a~~', '', 'a\nb', 'x ***', '~~']) assert(readLine(lineOf(ev({ title, start: null, end: null }))), title);   // always a line that's found again

// Apple → po.wor
let out = go({ pages: { [T]: '– hi\n' }, items: [ev(), task()] });
assert.strictEqual(out.pages[T], '– hi\n• call mum\n○ 10:00-11:00 dentist');
assert.deepStrictEqual(out.writes, []);
nothing(go({ links: out.links, pages: out.pages, items: [ev(), task()] }));                     // the next time: nothing
nothing(go({ items: [task({ done: true }), ev({ day: '2026-12-01' }), ev({ day: '2027-03-01' }), task({ day: null })] }));   // done, too old, too far, no day
// written on both sides already: one, not two
out = go({ pages: { [T]: '• Call mum *' }, items: [task()] });
nothing(out); assert.strictEqual(out.links.length, 1);

// po.wor → Apple: from today on, only what isn't done
out = go({ pages: { [T]: '• a\n  • sub\n× b\n○ 14:00 c\n– d', [TOMORROW]: '• e', '2026-12-15': '• old', tray: '• some day' } });
assert.deepStrictEqual(out.writes.map((w) => [w.do, w.kind, w.set.title, w.set.day, w.set.start]), [['add', 'task', 'a', T, null], ['add', 'event', 'c', T, 840], ['add', 'task', 'e', TOMORROW, null]]);

// changed in po.wor
const change = (item, line, o = {}) => go({ links: [linked(item)], pages: { [T]: line }, stamps: { [T]: 5 }, items: [item], ...o });
assert.deepStrictEqual(change(task(), '× call mum').writes[0].set, { done: true });
assert.deepStrictEqual(change(ev(), '○ 12:00 dentist').writes[0].set, { day: T, start: 720, end: null });
assert.deepStrictEqual(change(ev(), '○ 10:00-11:00 the dentist').writes[0].set, { title: 'the dentist' });
nothing(change(ev(), '⊗ 10:00-11:00 ◯⟦dentist⟧ *'));                                            // only yours: Apple has no done event, no circle
out = go({ links: [linked(task())], pages: { [T]: '› call mum', [TOMORROW]: '• call mum' }, stamps: { [T]: 5, [TOMORROW]: 5 }, items: [task()] });
assert.deepStrictEqual(out.writes.map((w) => [w.do, w.set]), [['change', { day: TOMORROW, start: null, end: null }]]);
out = go({ links: [linked(task())], pages: { tray: '• call mum' }, stamps: { [T]: 5, tray: 5 }, items: [task()] });
assert.deepStrictEqual(out.writes[0].set, { day: null, start: null, end: null });              // on the tray: no day

// changed in Apple: your circles, stars and lines under it stay
const there = (item, now, line) => go({ links: [linked(item, { line })], pages: { [T]: line + '\n  – bring x' }, items: [now] });
assert.strictEqual(there(task(), task({ done: true }), '• call ◯⟦mum⟧ **').pages[T], '× call ◯⟦mum⟧ **\n  – bring x');
assert.strictEqual(there(ev(), ev({ start: 720, end: 780 }), '○ 10:00-11:00 dentist *').pages[T], '○ 12:00-13:00 dentist *\n  – bring x');
assert.strictEqual(there(ev(), ev({ start: 720, end: 780 }), '○ 10:00 dentist').pages[T], '○ 12:00 dentist\n  – bring x');   // you wrote no end
assert.strictEqual(there(ev(), ev({ title: 'doctor' }), '○ 10:00-11:00 dentist').pages[T], '○ 10:00-11:00 doctor\n  – bring x');
assert.strictEqual(there(ev(), ev({ start: null, end: null }), '○ 10:00-11:00 dentist').pages[T], '○ dentist\n  – bring x');
out = there(ev(), ev({ day: TOMORROW }), '○ 10:00-11:00 dentist');
assert.deepStrictEqual(out.pages, { [T]: '', [TOMORROW]: '○ 10:00-11:00 dentist\n  – bring x' });
assert.deepStrictEqual(out.writes, []);

// changed on both sides: different things both stay, the same thing: the newest
out = go({ links: [linked(task())], pages: { [T]: '• call dad' }, stamps: { [T]: 50 }, items: [task({ done: true, changed: 90 })] });
assert.strictEqual(out.pages[T], '× call dad'); assert.deepStrictEqual(out.writes[0].set, { title: 'call dad' });
const both = (changed) => go({ links: [linked(task())], pages: { [T]: '• call dad' }, stamps: { [T]: 50 }, items: [task({ title: 'call mom', changed })] });
assert.deepStrictEqual(both(40).writes[0].set, { title: 'call dad' });
assert.strictEqual(both(90).pages[T], '• call mom');

// deleted in po.wor: asks, never deletes by itself. A repeating one is only left out
const standup = ev({ key: 'r|1', id: 'r', title: 'standup', locked: true });
out = go({ links: [linked(ev()), linked(standup)], pages: { [T]: '– x' }, stamps: { [T]: 5 }, items: [ev(), standup] });
nothing(out); assert.deepStrictEqual(out.links.map((l) => [Boolean(l.ask), Boolean(l.hidden)]), [[true, false], [false, true]]);
const again = go({ links: out.links, pages: { [T]: '– x' }, stamps: { [T]: 5 }, items: [ev(), standup] });
nothing(again); assert.strictEqual(again.links.length, 2);                                        // and they don't come back
assert.strictEqual(go({ links: out.links, pages: { [T]: lineOf(ev()) }, stamps: { [T]: 5 }, items: [ev()] }).links.filter((l) => l.ask).length, 0);   // undone: no question
// the page came from a phone that never had the line: it comes back, no question
out = go({ links: [linked(ev(), { wrote: 100 })], pages: { [T]: '• x' }, stamps: { [T]: 50 }, items: [ev()] });
assert.strictEqual(out.pages[T], '• x\n○ 10:00-11:00 dentist'); assert(!out.links[0].ask);

// deleted in Apple
const gone = (item, text, o = {}) => go({ links: [linked(item)], pages: { [item.day]: text }, ...o });
assert.deepStrictEqual(gone(ev(), '– x\n○ 10:00-11:00 dentist').pages, { [T]: '– x' });
assert.strictEqual(gone(ev(), '○ 10:00-11:00 dentist\n  – my note').pages[T], '○ ~~10:00-11:00 dentist~~\n  – my note');   // what you wrote under it stays
nothing(gone(task(), '× call mum'));                                                              // done: it stays
nothing(gone(task({ day: '2026-12-15' }), '• call mum'));                                         // past: it stays
nothing(gone(ev(), '○ 10:00-11:00 dentist', { lists: ['R'] }));                                   // its whole calendar isn't there: touch nothing
nothing(gone(ev(), '○ 10:00-11:00 dentist', { items: [ev({ key: 'e2', id: 'e2' })] }));          // the same one with a new id

// repeats: Apple's time comes back, ticking a reminder is fine
out = change(ev({ locked: true }), '○ 12:00-13:00 dentist');
assert.strictEqual(out.pages[T], '○ 10:00-11:00 dentist'); assert.deepStrictEqual(out.writes, []); assert.strictEqual(out.notes.length, 1);
assert.strictEqual(change(ev({ locked: true }), '○ 12:00 dentist').pages[T], '○ 10:00-11:00 dentist');
assert.deepStrictEqual(change(task({ locked: true }), '× call mum').writes[0].set, { done: true });
const water = (day) => task({ key: 'w|' + day, id: 'w', title: 'water', locked: true, day });
out = go({ links: [linked(water(T))], pages: { [T]: '• water' }, items: [water(TOMORROW)], ticked: [{ title: 'water', day: T }] });       // ticked in Apple: the next one is there
assert.deepStrictEqual(out.pages, { [T]: '× water', [TOMORROW]: '• water' });
out = go({ links: [linked(water(T))], pages: { [T]: '• water' }, items: [water(TOMORROW)] });       // only moved there: moved here
assert.deepStrictEqual(out.pages, { [T]: '', [TOMORROW]: '• water' });
const YESTERDAY = '2026-12-15', LONG_AGO = '2026-12-08', one = (o) => { assert.strictEqual(o.writes.length, 1, JSON.stringify(o.writes)); return o.writes[0]; };
assert.strictEqual(go({ links: [linked(water(YESTERDAY))], pages: { [YESTERDAY]: '• water' }, items: [water(T)], ticked: [{ title: 'water', day: YESTERDAY }] }).pages[YESTERDAY], '× water');   // also an overdue one
out = go({ links: [linked(water(YESTERDAY))], pages: { [YESTERDAY]: '› water', [T]: '• water' }, stamps: { [T]: 5, [YESTERDAY]: 5 }, items: [water(YESTERDAY)] });
nothing(out); assert.strictEqual(out.links.length, 1);                                            // planned on another day: no second reminder
nothing(go({ links: out.links, pages: { [YESTERDAY]: '› water', [T]: '• water' }, stamps: { [T]: 5 }, items: [water(YESTERDAY)] }));
assert.deepStrictEqual(one(go({ links: out.links, pages: { [YESTERDAY]: '› water', [T]: '× water' }, stamps: { [T]: 9 }, items: [water(YESTERDAY)] })).set, { done: true });

// older than a week and still to do: planned again, the same reminder moves
out = go({ links: [linked(task({ day: LONG_AGO }))], pages: { [LONG_AGO]: '› call mum', [T]: '• call mum' }, stamps: { [T]: 5 }, items: [task({ day: LONG_AGO })] });
assert.deepStrictEqual([one(out).do, one(out).set.day], ['change', T]);
// an event waiting on the tray
out = go({ links: [linked(ev())], pages: { tray: '○ 10:00-11:00 dentist' }, stamps: { tray: 5 }, items: [ev()] });
nothing(out); assert.strictEqual(out.links[0].day, 'tray');
assert.deepStrictEqual(one(go({ links: out.links, pages: { [TOMORROW]: '○ 10:00-11:00 dentist' }, stamps: { [TOMORROW]: 9 }, items: [ev()] })).set.day, TOMORROW);

// a phone that had the old page open sends it back, newer: Apple's change stays, no question, nothing written to Apple
const stale = (link, pages, items) => { const o = go({ links: [link], pages, stamps: { [T]: NOW + 50, [TOMORROW]: 1 }, items, now: NOW + 99 }); assert.deepStrictEqual(o.writes.filter((w) => w.set.title !== 'typed'), []); assert(!o.links.some((l) => l.ask || l.hidden)); return o; };
const after = (was, is) => go({ links: [linked(was)], pages: { [T]: lineOf(was) }, items: [is] }).links[0];
let brought = go({ items: [ev()] }).links[0];
out = stale(brought, { [T]: '• typed' }, [ev()]); assert.strictEqual(out.pages[T], '• typed\n○ 10:00-11:00 dentist');
assert(go({ links: out.links, pages: { [T]: '• typed' }, stamps: { [T]: NOW + 500 }, items: [ev()] }).links.some((l) => l.ask));   // gone again: that's you
assert.strictEqual(stale(go({ items: [standup] }).links[0], { [T]: '• typed' }, [standup]).pages[T], '• typed\n○ 10:00-11:00 standup');
assert.strictEqual(stale(after(ev(), ev({ title: 'doctor' })), { [T]: '○ 10:00-11:00 dentist\n• typed' }, [ev({ title: 'doctor' })]).pages[T], '○ 10:00-11:00 doctor\n• typed');
out = stale(after(ev(), ev({ day: TOMORROW })), { [T]: '○ 10:00-11:00 dentist\n• typed', [TOMORROW]: '○ 10:00-11:00 dentist' }, [ev({ day: TOMORROW })]);
assert.deepStrictEqual(out.pages, { [T]: '• typed' });
// and what you changed on that old page is still yours
out = go({ links: [after(task(), task({ done: true }))], pages: { [T]: '• call mum today' }, stamps: { [T]: NOW + 50 }, items: [task({ done: true })], now: NOW + 99 });
assert.deepStrictEqual(one(out).set, { title: 'call mum today' }); assert.strictEqual(out.pages[T], '× call mum today');

// kept in Apple only: a new line that looks like it is a new one
const hid = linked(ev({ title: 'team lunch' }), { hidden: true });
out = go({ links: [hid], pages: { [T]: '○ 15:00 team lunch prep' }, stamps: { [T]: 5 }, items: [ev({ title: 'team lunch' })] });
assert.strictEqual(one(out).do, 'add');
// a time inside Apple's name
const bank = task({ title: 'Call bank 3pm' });
assert.deepStrictEqual(change(bank, '• Call the bank 3pm').writes[0].set, { title: 'Call the bank', day: T, start: 900, end: null });
assert.deepStrictEqual(go({ links: [linked(bank)], pages: { [T]: '• Call bank 3pm' }, items: [{ ...bank, day: TOMORROW }] }).pages, { [T]: '', [TOMORROW]: '• Call bank 3pm' });
nothing(go({ pages: { [T]: '• Call bank 3pm' }, items: [bank] }));
// the first time, done here already: no second line, and the tick goes to Apple
out = go({ pages: { [T]: '× call mum\n⊗ 10:00-11:00 dentist' }, items: [task(), ev()] });
nothing(out); assert.deepStrictEqual(one(go({ links: out.links, pages: { [T]: '× call mum\n⊗ 10:00-11:00 dentist' }, items: [task(), ev()] })).set, { done: true });
console.log('apple: ok');
