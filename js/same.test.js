// node js/same.test.js: every card named in study/data/same.json is still there, and every job has at least two ways
const assert = require('assert');
const read = (name) => require('../study/data/' + name + '.json');
for (const { job, group, tip, cards } of read('same')) {
  assert(group && tip, job + ': no group or tip');
  for (const lang in cards) for (const id of cards[lang]) assert(read(lang).some((c) => c.id === id), job + ': no card ' + lang + ' ' + id);
  assert(Object.values(cards).flat().length > 1, job + ': only one way');
}
console.log('same jobs: ok');
