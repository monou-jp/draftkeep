const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { JSDOM } = require('jsdom');
const D = require('../src/draftkeep.js');
const SRC = fs.readFileSync(path.join(__dirname, '../src/draftkeep.js'), 'utf8');

// ページを開いた状態を作る。storage を渡すと、前のページの保存内容を引き継ぐ
function page(body, { storage, config, url = 'https://example.test/nippo' } = {}) {
    const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${body}</body></html>`, { url, runScripts: 'outside-only' });
    const w = dom.window;
    if (storage) for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
    if (config) w.DRAFTKEEP_CONFIG = config;
    w.console.warn = () => {}; w.console.error = () => {};
    w.eval(SRC);
    // jsdom ではこの時点で readyState が loading のまま。init は何度呼んでもよい
    if (w.document.readyState === 'loading' && !(config && config.autoInit === false)) w.DraftKeep.init();
    return w;
}
function dump(w) { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; }
function type(w, sel, value) { const e = w.document.querySelector(sel); e.value = value; e.dispatchEvent(new w.Event('input', { bubbles: true })); }
function check(w, sel, on) { const e = w.document.querySelector(sel); e.checked = on; e.dispatchEvent(new w.Event('change', { bubbles: true })); }
const FORM = `<form id="f" data-draftkeep="nippo" data-draftkeep-user="u1">
  <input name="site"><textarea name="report"></textarea>
  <select name="kind"><option>a</option><option>b</option></select>
  <select name="tags" multiple><option>x</option><option>y</option><option>z</option></select>
  <input type="checkbox" name="tool" value="ladder"><input type="checkbox" name="tool" value="gen">
  <input type="radio" name="r" value="1"><input type="radio" name="r" value="2">
  <input type="password" name="pw"><input type="hidden" name="csrf" value="t">
  <input name="card" autocomplete="cc-number"><input name="otp" autocomplete="one-time-code">
  <div data-draftkeep-ignore><input name="memo"></div>
  <button>送信</button></form><p data-draftkeep-status="nippo"></p>`;

test('保存期限の書き方', () => {
    assert.equal(D.ttlMs('30m'), 18e5); assert.equal(D.ttlMs('24h'), 864e5); assert.equal(D.ttlMs('7d'), 6048e5); assert.equal(D.ttlMs(1000), 1000);
    assert.throws(() => D.ttlMs('forever')); assert.throws(() => D.ttlMs('0h')); assert.throws(() => D.ttlMs(-1));
});
test('時刻の表示', () => {
    const n = new Date(2026, 11, 23, 15, 0).getTime();
    assert.equal(D.clock(new Date(2026, 11, 23, 9, 5).getTime(), n), '9:05');
    assert.equal(D.clock(new Date(2026, 11, 22, 9, 5).getTime(), n), '12/22 9:05');
});
test('書き換えられた保存内容は使わない', () => {
    assert.equal(D._parse('{'), null);
    assert.equal(D._parse('{"v":2,"exp":1,"drafts":[]}'), null);
    const v = D._parse(JSON.stringify({ v: 1, exp: 9, drafts: [
        { at: 1, fields: [['a', 0, 'v', 'ok']] },
        { at: 2, fields: [['a', 0, 'm', 'notarray']] },
        { at: 3, fields: [['a', 0, 'c', 'yes', 'x']] },
        { at: 'x', fields: [] }] }));
    assert.equal(v.drafts.length, 1);
});

test('保存して、次に開いたときに確認を出し、戻せる', () => {
    let w = page(FORM);
    type(w, '[name=site]', '本社'); type(w, '[name=report]', '点検した');
    w.document.querySelector('[name=kind]').value = 'b';
    w.document.querySelector('[name=tags]').options[2].selected = true;
    check(w, '[value=gen]', true); check(w, '[name=r][value="2"]', true);
    type(w, '[name=pw]', 'secret'); type(w, '[name=card]', '4111'); type(w, '[name=otp]', '123456'); type(w, '[name=memo]', 'ないしょ');
    assert.equal(w.DraftKeep.get('#f').save(), true);
    const saved = dump(w);
    const raw = saved['draftkeep:u1:nippo'];
    assert.ok(raw);
    for (const s of ['secret', '4111', '123456', 'ないしょ', '"csrf"']) assert.ok(!raw.includes(s), s + ' を保存しない');
    assert.match(w.document.querySelector('[data-draftkeep-status]').textContent, /保存しました/);

    w = page(FORM, { storage: saved });
    const bar = w.document.querySelector('.draftkeep-bar');
    assert.ok(bar, '確認バーが出る');
    assert.equal(w.document.querySelector('[name=site]').value, '', '確認前は戻さない');
    const k = w.DraftKeep.get('#f');
    assert.equal(k.hasDraft(), true); assert.equal(k.drafts().length, 1);
    let ev = null; w.document.addEventListener('draftkeep:restore', e => { ev = e.detail; });
    bar.querySelector('button').click();
    assert.equal(w.document.querySelector('[name=site]').value, '本社');
    assert.equal(w.document.querySelector('[name=report]').value, '点検した');
    assert.equal(w.document.querySelector('[name=kind]').value, 'b');
    assert.deepEqual([...w.document.querySelector('[name=tags]').selectedOptions].map(o => o.value), ['z']);
    assert.equal(w.document.querySelector('[value=gen]').checked, true);
    assert.equal(w.document.querySelector('[value=ladder]').checked, false);
    assert.equal(w.document.querySelector('[name=r][value="2"]').checked, true);
    assert.deepEqual([...ev.missing], []);
    assert.equal(w.document.querySelector('.draftkeep-bar'), null);
});

test('「使わない」で消える。決める前に入力しても前回のぶんは残る', () => {
    let w = page(FORM); type(w, '[name=site]', '前回'); w.DraftKeep.get('#f').save();
    w = page(FORM, { storage: dump(w) });
    type(w, '[name=site]', '今回'); w.DraftKeep.get('#f').save();
    const drafts = JSON.parse(dump(w)['draftkeep:u1:nippo']).drafts;
    assert.equal(drafts.length, 2, '両方残る');
    w = page(FORM, { storage: dump(w) });
    assert.equal(w.document.querySelectorAll('.draftkeep-bar button').length, 3, '続き / 古い方 / 使わない');
    w.document.querySelectorAll('.draftkeep-bar button')[2].click();
    assert.equal(dump(w)['draftkeep:u1:nippo'], undefined);
});

test('利用者ごとに分かれ、clearAll でその人のぶんだけ消える', () => {
    let w = page(FORM); type(w, '[name=site]', 'u1のもの'); w.DraftKeep.get('#f').save();
    const other = FORM.replace('data-draftkeep-user="u1"', 'data-draftkeep-user="u2"');
    w = page(other, { storage: dump(w) });
    assert.equal(w.document.querySelector('.draftkeep-bar'), null, 'ほかの人の下書きは出ない');
    type(w, '[name=site]', 'u2のもの'); w.DraftKeep.get('#f').save();
    assert.equal(Object.keys(dump(w)).length, 2);
    w.DraftKeep.clearAll('u1');
    assert.deepEqual(Object.keys(dump(w)), ['draftkeep:u2:nippo']);
});

test('期限切れは読み込み時に消え、古い下書きは保存のたびに延びない', () => {
    const now = Date.now(), f = [['site', 0, 'v', 'x']];
    const w = page(FORM, { storage: {
        'draftkeep:u1:old': JSON.stringify({ v: 1, exp: now - 1, drafts: [{ at: now - 2e5, fields: f }] }),
        'draftkeep:u1:broken': '{oops',
        'other-app': 'keep',
        'draftkeep:u1:nippo': JSON.stringify({ v: 1, exp: now + 864e5, drafts: [{ at: now - 1000, fields: f }, { at: now - 9e7, fields: f }] })
    } });
    const s = dump(w);
    assert.deepEqual(Object.keys(s).sort(), ['draftkeep:u1:nippo', 'other-app']);
    assert.equal(w.DraftKeep.get('#f').drafts().length, 1, '24時間を過ぎた古い下書きは出さない');
});

test('送信すると消える。clear="success" なら残し、完了ページで消す', () => {
    let w = page(FORM); type(w, '[name=site]', 'x'); w.DraftKeep.get('#f').save();
    w.document.getElementById('f').addEventListener('submit', e => e.preventDefault(), { once: false });
    // preventDefault された送信（fetch など）では消さない
    w.document.getElementById('f').requestSubmit();
    assert.ok(dump(w)['draftkeep:u1:nippo']);
    w.DraftKeep.get('#f').clear();
    assert.equal(dump(w)['draftkeep:u1:nippo'], undefined);

    w = page(FORM); type(w, '[name=site]', 'x');
    w.dispatchEvent(new w.Event('submit')); // window に届くが form ではないので無視
    const f = w.document.getElementById('f');
    f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    assert.equal(dump(w)['draftkeep:u1:nippo'], undefined, '送信時に消える');

    const success = FORM.replace('data-draftkeep="nippo"', 'data-draftkeep="nippo" data-draftkeep-clear="success"');
    w = page(success); type(w, '[name=site]', 'x');
    w.document.getElementById('f').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    assert.ok(dump(w)['draftkeep:u1:nippo'], '送信時には残す');
    w = page('<div data-draftkeep-clear="nippo" data-draftkeep-user="u1"></div>', { storage: dump(w) });
    assert.deepEqual(dump(w), {}, '完了ページで消える');
});

test('欄の種類が変わった・欄がなくなったときは、無理に戻さない', () => {
    const now = Date.now();
    const storage = { 'draftkeep:u1:nippo': JSON.stringify({ v: 1, exp: now + 1e6, drafts: [{ at: now, fields: [['tool', 0, 'v', 'evil'], ['gone', 0, 'v', 'x'], ['site', 0, 'v', 'ok']] }] }) };
    const w = page(FORM, { storage, config: { restore: 'auto' } });
    assert.equal(w.document.querySelector('[value=ladder]').value, 'ladder', 'チェックボックスの value を書き換えない');
    assert.equal(w.document.querySelector('[name=site]').value, 'ok');
});

test('同じ value のチェックボックスが並ぶ明細行でも、正しい行に戻す', () => {
    const rows = `<form id="f" data-draftkeep="rows"><input type="checkbox" name="done" value="1"><input type="checkbox" name="done" value="1"><input type="checkbox" name="done" value="1"></form>`;
    let w = page(rows); check(w, '[name=done]:nth-of-type(3)', true); w.DraftKeep.get('#f').save();
    w = page(rows, { storage: dump(w), config: { restore: 'auto' } });
    assert.deepEqual([...w.document.querySelectorAll('[name=done]')].map(e => e.checked), [false, false, true]);
});

test('設定ミスのフォームがあっても、ほかのフォームは動く。get は見つからなければ null', () => {
    const w = page(`<form id="bad" data-draftkeep="a" data-draftkeep-ttl="ずっと"><input name="x"></form><form id="ok" data-draftkeep="b"><input name="x"></form>`);
    assert.equal(w.DraftKeep.get('#bad'), null);
    assert.ok(w.DraftKeep.get('#ok'));
    assert.equal(w.DraftKeep.get('#none'), null);
});

test('英語表示と文言の差し替え、CSP の nonce', () => {
    const now = Date.now(), storage = { 'draftkeep::en': JSON.stringify({ v: 1, exp: now + 1e6, drafts: [{ at: now, fields: [['x', 0, 'v', 'hi']] }] }) };
    const w = page(`<form id="f" data-draftkeep="en" data-draftkeep-lang="en"><input name="x"></form>`, { storage, config: { nonce: 'abc', text: { discard: 'No thanks' } } });
    const bar = w.document.querySelector('.draftkeep-bar');
    assert.match(bar.textContent, /Continue editing/);
    assert.match(bar.textContent, /No thanks/);
    assert.equal(bar.getAttribute('aria-label'), 'Restore draft');
    assert.equal(w.document.getElementById('draftkeep-css').getAttribute('nonce'), 'abc');
});

test('css: false なら CSS を差し込まない。manual では確認を出さない', () => {
    const now = Date.now(), storage = { 'draftkeep::m': JSON.stringify({ v: 1, exp: now + 1e6, drafts: [{ at: now, fields: [['x', 0, 'v', 'hi']] }] }) };
    let w = page(`<form id="f" data-draftkeep="m"><input name="x"></form>`, { storage, config: { css: false } });
    assert.ok(w.document.querySelector('.draftkeep-bar'));
    assert.equal(w.document.getElementById('draftkeep-css'), null);
    w = page(`<form id="f" data-draftkeep="m" data-draftkeep-restore="manual"><input name="x"></form>`, { storage });
    assert.equal(w.document.querySelector('.draftkeep-bar'), null);
    const k = w.DraftKeep.get('#f');
    assert.equal(k.hasDraft(), true);
    assert.deepEqual([...k.restore(0).missing], []);
    assert.equal(w.document.querySelector('[name=x]').value, 'hi');
});

test('autoInit: false なら自動で動かず、mount で後から付けられる', () => {
    const w = page(`<form id="f"><input name="x"></form>`, { config: { autoInit: false } });
    assert.equal(w.DraftKeep.get('#f'), null);
    const k = w.DraftKeep.mount(w.document.getElementById('f'), { key: 'later', user: 7 });
    assert.equal(k.key, 'draftkeep:7:later');
    type(w, '[name=x]', 'v'); k.save();
    assert.ok(dump(w)['draftkeep:7:later']);
    k.destroy();
    assert.equal(w.DraftKeep.get('#f'), null);
});

test('保存できないときは error イベントを出す', () => {
    const w = page(`<form id="f" data-draftkeep="q"><input name="x"></form><p data-draftkeep-status="q"></p>`);
    const k = w.DraftKeep.get('#f');
    k.store = { setItem() { throw new Error('QuotaExceededError'); }, removeItem() {} };
    let got = null; w.document.addEventListener('draftkeep:error', e => { got = e.detail.error; });
    type(w, '[name=x]', 'v');
    assert.equal(k.save(), false);
    assert.match(String(got), /Quota/);
    assert.equal(w.document.querySelector('[data-draftkeep-status]').getAttribute('data-state'), 'error');
});

test('dist は src から作られている', () => {
    const dist = path.join(__dirname, '../dist/draftkeep.js');
    if (!fs.existsSync(dist)) return;
    assert.equal(fs.readFileSync(dist, 'utf8'), SRC, 'npm run build を実行してください');
});
