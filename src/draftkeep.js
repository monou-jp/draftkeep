/*!
 * DraftKeep v1.1.0 - 書きかけのフォームを自動で保存し、あとから戻せるライブラリ
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
(function (root, factory) {
    'use strict';
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.DraftKeep = api;
})(typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.1.0', PREFIX = 'draftkeep:', MAX_DRAFTS = 3;
    var DEFAULTS = {
        key: '',                 // 保存名（data-draftkeep の値）
        user: '',                // 共有端末では利用者IDなどを渡し、人ごとに分ける
        storage: 'local',        // local: 閉じても残る / session: タブを閉じると消える
        ttl: '24h',              // 保存期限（30m / 24h / 7d）
        restore: 'ask',          // ask: 確認を出す / auto: 自動で戻す / manual: API から戻す
        clear: 'submit',         // submit: 送信時に消す / success: 完了ページで消す
        warn: false,             // 未送信のまま離れるときに確認する
        exclude: '',             // 保存しない欄のセレクタ
        delay: 600,              // 入力が止まってから保存するまでの時間（ミリ秒）
        lang: 'ja',              // 表示の言語（ja / en）
        text: null,              // 表示文言の一部を差し替える
        css: true,               // false にすると、確認バーの CSS を差し込まない
        nonce: '',               // CSP の nonce（省略時は読み込んだ script の nonce を使う）
        onSave: null, onRestore: null, onBeforeRestore: null, onError: null
    };
    var TEXTS = {
        ja: {
            found: '{time} に入力していた内容が残っています。', restore: '続きから入力する', older: '{time} の内容に戻す', discard: '使わない',
            saved: '{time} に下書きを保存しました', failed: '下書きを保存できませんでした', restored: '下書きを戻しました', label: '下書きの復元'
        },
        en: {
            found: 'You have unsaved input from {time}.', restore: 'Continue editing', older: 'Use the version from {time}', discard: 'Dismiss',
            saved: 'Draft saved at {time}', failed: 'Could not save the draft', restored: 'Draft restored', label: 'Restore draft'
        }
    };

    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) { for (var k in from) if (has(from, k) && from[k] != null) to[k] = from[k]; return to; }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function ttlMs(v) {
        if (typeof v === 'number' && v > 0 && isFinite(v)) return v;
        var m = /^(\d+(?:\.\d+)?)\s*(m|h|d)$/.exec(String(v).trim());
        if (!m || !(+m[1] > 0)) throw new Error('DraftKeep: 保存期限は 30m / 24h / 7d の形で指定してください: ' + v);
        return m[1] * { m: 6e4, h: 36e5, d: 864e5 }[m[2]];
    }
    function clock(ts, now) {
        var d = new Date(ts), n = new Date(now || Date.now()), t = d.getHours() + ':' + pad(d.getMinutes());
        return d.toDateString() === n.toDateString() ? t : (d.getMonth() + 1) + '/' + d.getDate() + ' ' + t;
    }
    // 保存領域の中身は書き換えられている可能性があるので、形を確かめてから使う
    function isStr(s) { return typeof s === 'string'; }
    function validField(f) {
        if (!Array.isArray(f) || !isStr(f[0]) || typeof f[1] !== 'number' || f[1] < 0 || f[1] % 1) return false;
        if (f[2] === 'v') return isStr(f[3]);
        if (f[2] === 'c') return typeof f[3] === 'boolean' && isStr(f[4]);
        if (f[2] === 'm') return Array.isArray(f[3]) && f[3].every(isStr);
        return false;
    }
    function parse(json) {
        var v;
        try { v = JSON.parse(json); } catch (e) { return null; }
        if (!v || v.v !== 1 || typeof v.exp !== 'number' || !Array.isArray(v.drafts)) return null;
        v.drafts = v.drafts.filter(function (d) { return d && typeof d.at === 'number' && Array.isArray(d.fields) && d.fields.every(validField); });
        return v;
    }
    if (!document) return { version: VERSION, ttlMs: ttlMs, clock: clock, texts: TEXTS, text: TEXTS.ja, _parse: parse };

    // <script nonce="…"> で読み込まれたときは、その nonce を CSS にも付ける
    var SCRIPT_NONCE = (function () { var s = document.currentScript; return s && (s.nonce || s.getAttribute('nonce')) || ''; })();
    function config() { return window.DRAFTKEEP_CONFIG || {}; }
    function store(kind) { try { return kind === 'session' ? window.sessionStorage : window.localStorage; } catch (e) { return null; } }
    function readKey(st, key) { try { return parse(st.getItem(key)); } catch (e) { return null; } }
    function eachStore(fn) { ['local', 'session'].forEach(function (k) { var st = store(k); if (st) try { fn(st); } catch (e) { /* 保存領域が使えない */ } }); }
    function keysOf(st) { var out = [], i, k; for (i = 0; i < st.length; i++) { k = st.key(i); if (k && k.indexOf(PREFIX) === 0) out.push(k); } return out; }
    function userPrefix(user) { return PREFIX + encodeURIComponent(user == null ? '' : String(user)) + ':'; }

    // 期限切れの下書きを、開いていない画面のぶんも含めて消す
    function sweep() {
        eachStore(function (st) {
            keysOf(st).forEach(function (key) {
                var v = readKey(st, key);
                if (!v || v.exp <= Date.now() || !v.drafts.length) st.removeItem(key);
            });
        });
    }
    function clearAll(user) {
        eachStore(function (st) {
            keysOf(st).forEach(function (key) { if (user == null || key.indexOf(userPrefix(user)) === 0) st.removeItem(key); });
        });
        forms.forEach(function (f) { if (user == null || f.options.user === String(user)) { f.pending = []; f.dirty = false; f.stopped = true; clearTimeout(f.timer); f.closeBar(); } });
    }

    var SECRET = /^(password|hidden|file|submit|button|reset|image)$/;
    // WarekiInput のように name を隠し項目へ移す部品では、元の名前で扱う
    function nameOf(e) { return e.name || (e.getAttribute && e.getAttribute('data-original-name')) || ''; }
    function kindOf(e) { return e.type === 'checkbox' || e.type === 'radio' ? 'c' : e.type === 'select-multiple' ? 'm' : 'v'; }
    function saveable(e, o) {
        if (!nameOf(e) || SECRET.test(e.type) || /^(BUTTON|FIELDSET|OUTPUT|OBJECT)$/.test(e.tagName)) return false;
        if (/(^|\s)(cc-\S+|one-time-code|current-password|new-password)(\s|$)/.test(e.getAttribute('autocomplete') || '')) return false;
        if (e.closest('[data-draftkeep-ignore]')) return false;
        return !(o.exclude && e.matches(o.exclude));
    }
    function fire(form, name, detail) { form.dispatchEvent(new CustomEvent('draftkeep:' + name, { bubbles: true, detail: detail || {} })); }

    function Keeper(form, opts) {
        var a = function (n) { return form.getAttribute('data-draftkeep-' + n); }, c = config(), o = extend({}, DEFAULTS), self = this;
        extend(o, c); o.text = null;
        extend(o, { key: form.getAttribute('data-draftkeep'), user: a('user'), storage: a('storage'), ttl: a('ttl'), restore: a('restore'), clear: a('clear'), exclude: a('exclude'), delay: a('delay'), lang: a('lang') });
        if (a('warn') != null) o.warn = a('warn') !== 'false';
        extend(o, opts || {});
        o.user = String(o.user);
        o.delay = +o.delay >= 0 ? +o.delay : DEFAULTS.delay;
        if (!/^(ask|auto|manual)$/.test(o.restore)) o.restore = DEFAULTS.restore;
        if (!/^(submit|success)$/.test(o.clear)) o.clear = DEFAULTS.clear;
        this.text = extend(extend(extend({}, TEXTS[o.lang] || TEXTS.ja), c.text || {}), (opts && opts.text) || {});
        this.form = form; this.options = o; this.ttl = ttlMs(o.ttl);
        this.store = store(o.storage === 'session' ? 'session' : 'local');
        this.key = userPrefix(o.user) + (o.key || window.location.pathname + '#' + (form.id || Array.prototype.indexOf.call(document.forms, form)));
        this.pending = []; this.dirty = false; this.stopped = false; this.timer = 0;
        this.initial = JSON.stringify(this.collect());

        this.onInput = function (e) {
            if (self.restoring || !e.target || e.target.form !== form) return;
            self.stopped = false;
            self.dirty = JSON.stringify(self.collect()) !== self.initial;
            clearTimeout(self.timer);
            self.timer = setTimeout(function () { self.save(); }, o.delay);
        };
        document.addEventListener('input', this.onInput);
        document.addEventListener('change', this.onInput);
        this.onSubmit = function (e) {
            if (e.target !== form || e.defaultPrevented) return;      // 非同期送信なら成功後に clear() を呼ぶ
            if (o.clear === 'submit') self.clear(); else { self.save(); self.dirty = false; }
            self.leaving = true;
        };
        window.addEventListener('submit', this.onSubmit);
        this.flush = function () { if (self.dirty && !self.stopped) self.save(); };
        window.addEventListener('pagehide', this.flush);
        this.onVis = function () { if (document.hidden) self.flush(); };
        document.addEventListener('visibilitychange', this.onVis);
        this.onReset = function () { setTimeout(function () { self.clear(); }, 0); };
        form.addEventListener('reset', this.onReset);
        this.onLeave = function (e) { if (o.warn && self.dirty && !self.leaving) { e.preventDefault(); e.returnValue = ''; } };
        window.addEventListener('beforeunload', this.onLeave);
        this.onShow = function (e) { if (e.persisted) self.leaving = false; };
        window.addEventListener('pageshow', this.onShow);

        var data = this.store && readKey(this.store, this.key), now = Date.now();
        if (data && data.exp > now) {
            // 古い下書きは、それぞれの保存時刻から期限を数える（保存のたびに延びないように）
            this.pending = data.drafts.filter(function (d) { return d.at + self.ttl > now && JSON.stringify(d.fields) !== self.initial; }).slice(0, MAX_DRAFTS);
            if (this.pending.length) {
                if (o.restore === 'auto') this.restore(); else if (o.restore === 'ask') this.ask();
            }
        }
    }

    // [name, 同名内の番号, 種類, 値(, value)] の並びで持つ
    Keeper.prototype.collect = function () {
        var o = this.options, count = Object.create(null), out = [];
        Array.prototype.forEach.call(this.form.elements, function (e) {
            if (!saveable(e, o)) return;
            var name = nameOf(e), i = count[name] = name in count ? count[name] + 1 : 0, k = kindOf(e);
            if (k === 'c') out.push([name, i, k, e.checked, e.value]);
            else if (k === 'm') out.push([name, i, k, Array.prototype.filter.call(e.options, function (x) { return x.selected; }).map(function (x) { return x.value; })]);
            else out.push([name, i, k, e.value]);
        });
        return out;
    };

    Keeper.prototype.save = function () {
        clearTimeout(this.timer);
        var fields = this.collect(), now = Date.now(), json = JSON.stringify(fields);
        if (json === this.initial && !this.pending.length) { this.remove(); return false; }
        // 前回の下書きを戻すか決めていない間は、上書きせずに両方残す
        var drafts = (json === this.initial ? [] : [{ at: now, fields: fields }]).concat(this.pending).slice(0, MAX_DRAFTS);
        try {
            if (!this.store) throw new Error('ブラウザの保存領域を使えません');
            this.store.setItem(this.key, JSON.stringify({ v: 1, exp: now + this.ttl, drafts: drafts }));
        } catch (e) {
            this.status(this.text.failed, 'error');
            if (this.options.onError) this.options.onError(e, this); else if (window.console) console.warn('DraftKeep: 保存できませんでした', e);
            fire(this.form, 'error', { error: e });
            return false;
        }
        this.savedAt = now;
        this.status(this.text.saved.replace('{time}', clock(now)), 'saved');
        if (this.options.onSave) this.options.onSave(this);
        fire(this.form, 'save', { at: now });
        return true;
    };
    Keeper.prototype.remove = function () { try { if (this.store) this.store.removeItem(this.key); } catch (e) { /* 使えない */ } };

    Keeper.prototype.restore = function (index) {
        var d = this.pending[index || 0], o = this.options, map = Object.create(null), missing = [], touched = [];
        if (!d) return null;
        this.restoring = true;
        try {
            if (o.onBeforeRestore) o.onBeforeRestore(d.fields, this);     // 明細行の追加など、欄を先に用意する場面用
            fire(this.form, 'beforerestore', { fields: d.fields, at: d.at });
            Array.prototype.forEach.call(this.form.elements, function (e) { var n = nameOf(e); if (saveable(e, o)) (map[n] = map[n] || []).push(e); });
            d.fields.forEach(function (f) {
                var list = map[f[0]], e = list && list[f[1]], old, same;
                if (f[2] === 'c' && list) {
                    // 同じ name のチェックボックスやラジオは、value で探す
                    same = list.filter(function (x) { return kindOf(x) === 'c' && x.value === f[4]; });
                    e = e && same.indexOf(e) >= 0 ? e : same[0];
                }
                // 画面が変わり、欄の種類が違うときは戻さない（チェックボックスの value を書き換えないため）
                if (!e || kindOf(e) !== f[2]) { missing.push(f[0]); return; }
                if (f[2] === 'c') { old = e.checked; e.checked = f[3]; if (old !== e.checked) touched.push(e); }
                else if (f[2] === 'm') { Array.prototype.forEach.call(e.options, function (x) { x.selected = f[3].indexOf(x.value) >= 0; }); touched.push(e); }
                else if (e.value !== f[3]) { e.value = f[3]; if (e.value !== f[3]) missing.push(f[0]); touched.push(e); }
            });
            // 表示の切り替えや計算が追従するよう、変わった欄だけ通知する
            touched.forEach(function (e) {
                e.dispatchEvent(new Event('input', { bubbles: true }));
                e.dispatchEvent(new Event('change', { bubbles: true }));
            });
        } finally {
            this.restoring = false;
        }
        this.pending = []; this.dirty = true; this.stopped = false;
        this.save(); this.closeBar();
        this.status(this.text.restored, 'restored');
        var r = { at: d.at, missing: missing };
        if (missing.length && window.console) console.warn('DraftKeep: 戻せなかった欄があります: ' + missing.join(', '));
        if (o.onRestore) o.onRestore(r, this);
        fire(this.form, 'restore', r);
        return r;
    };
    // 戻せる下書きの一覧（restore: manual のときに、独自の画面を作る用）
    Keeper.prototype.drafts = function () {
        return this.pending.map(function (d) { return { at: d.at, fields: JSON.parse(JSON.stringify(d.fields)) }; });
    };
    Keeper.prototype.hasDraft = function () { return this.pending.length > 0; };
    Keeper.prototype.discard = function () {
        this.pending = []; this.closeBar();
        if (this.dirty) this.save(); else this.remove();
        fire(this.form, 'discard');
    };
    Keeper.prototype.clear = function () {
        clearTimeout(this.timer);
        this.pending = []; this.dirty = false; this.stopped = true;
        this.remove();
        this.closeBar(); this.status('', '');
        fire(this.form, 'clear');
    };
    Keeper.prototype.status = function (text, state) {
        var key = this.options.key;
        Array.prototype.forEach.call(document.querySelectorAll('[data-draftkeep-status]'), function (n) {
            if ((n.getAttribute('data-draftkeep-status') || key) !== key) return;
            n.textContent = text; n.setAttribute('data-state', state);
        });
    };

    var CSS = '.draftkeep-bar{display:flex;flex-wrap:wrap;gap:.5em .75em;align-items:center;padding:.75em 1em;margin:0 0 1em;border:1px solid var(--draftkeep-line,#d9a400);border-radius:.4em;background:var(--draftkeep-bg,#fff8e1);color:var(--draftkeep-fg,#3a2e00);line-height:1.6}' +
        '.draftkeep-bar p{margin:0;flex:1 1 14em}.draftkeep-bar button{font:inherit;padding:.35em .9em;border:1px solid currentColor;border-radius:.35em;background:#fff;color:inherit;cursor:pointer}' +
        '.draftkeep-bar button:first-of-type{background:var(--draftkeep-fg,#3a2e00);color:#fff;font-weight:700}' +
        '.draftkeep-bar button:focus-visible{outline:3px solid var(--draftkeep-focus,#0b5c7a);outline-offset:2px}';
    Keeper.prototype.ask = function () {
        var self = this, o = this.options, bar = document.createElement('div'), p = document.createElement('p');
        if (o.css !== false && !document.getElementById('draftkeep-css')) {
            var s = document.createElement('style'), nonce = o.nonce || SCRIPT_NONCE;
            s.id = 'draftkeep-css'; s.textContent = CSS;
            if (nonce) s.setAttribute('nonce', nonce);
            (document.head || document.documentElement).insertBefore(s, (document.head || document.documentElement).firstChild);
        }
        function button(text, fn) {
            var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', fn); bar.appendChild(b);
        }
        this.closeBar();
        bar.className = 'draftkeep-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', this.text.label);
        p.textContent = this.text.found.replace('{time}', clock(this.pending[0].at)); bar.appendChild(p);
        this.pending.forEach(function (d, i) {
            button(i ? self.text.older.replace('{time}', clock(d.at)) : self.text.restore, function () { self.restore(i); });
        });
        button(this.text.discard, function () { self.discard(); });
        this.form.insertBefore(bar, this.form.firstChild);
        this.bar = bar;
    };
    Keeper.prototype.closeBar = function () { if (this.bar) { if (this.bar.parentNode) this.bar.parentNode.removeChild(this.bar); this.bar = null; } };
    Keeper.prototype.destroy = function () {
        clearTimeout(this.timer); this.closeBar();
        document.removeEventListener('input', this.onInput); document.removeEventListener('change', this.onInput);
        document.removeEventListener('visibilitychange', this.onVis);
        window.removeEventListener('submit', this.onSubmit); window.removeEventListener('pagehide', this.flush);
        window.removeEventListener('beforeunload', this.onLeave); window.removeEventListener('pageshow', this.onShow);
        this.form.removeEventListener('reset', this.onReset);
        forms = forms.filter(function (f) { return f !== this; }, this);
        delete this.form.__draftkeep;
    };

    var forms = [];
    function mount(form, opts) {
        if (form.__draftkeep) return form.__draftkeep;
        var k = new Keeper(form, opts); form.__draftkeep = k; forms.push(k);
        return k;
    }
    function init(rootNode) {
        var base = rootNode || document, out = [];
        // 完了ページに <div data-draftkeep-clear="保存名" data-draftkeep-user="…"> を置くと下書きを消す
        Array.prototype.forEach.call(base.querySelectorAll('[data-draftkeep-clear]:not(form)'), function (n) {
            var u = n.getAttribute('data-draftkeep-user'), key = userPrefix(u != null ? u : config().user) + n.getAttribute('data-draftkeep-clear');
            eachStore(function (st) { st.removeItem(key); });
        });
        // 1つのフォームの設定ミスで、ほかのフォームまで止めない
        Array.prototype.forEach.call(base.querySelectorAll('form[data-draftkeep]'), function (f) {
            try { out.push(mount(f)); } catch (e) { if (window.console) console.error(e); }
        });
        return out;
    }
    function get(f) {
        var el = typeof f === 'string' ? document.querySelector(f) : f;
        return (el && el.__draftkeep) || null;
    }
    sweep();
    if (config().autoInit !== false) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); }); else init();
    }
    return { version: VERSION, init: init, mount: mount, get: get, clearAll: clearAll, sweep: sweep, text: TEXTS.ja, texts: TEXTS, ttlMs: ttlMs, clock: clock };
});
