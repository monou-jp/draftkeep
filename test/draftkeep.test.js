const test = require('node:test'), assert = require('node:assert/strict');
const D = require('../draftkeep.js');
test('保存期限の書き方', () => { assert.equal(D.ttlMs('30m'), 18e5); assert.equal(D.ttlMs('24h'), 864e5); assert.equal(D.ttlMs('7d'), 6048e5); assert.throws(() => D.ttlMs('forever')); });
test('時刻の表示', () => { const n = new Date(2026, 11, 23, 15, 0).getTime(); assert.equal(D.clock(new Date(2026, 11, 23, 9, 5).getTime(), n), '9:05'); assert.equal(D.clock(new Date(2026, 11, 22, 9, 5).getTime(), n), '12/22 9:05'); });
