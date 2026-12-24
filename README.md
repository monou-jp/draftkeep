# DraftKeep

[![CI](https://github.com/monou-jp/draftkeep/actions/workflows/ci.yml/badge.svg)](https://github.com/monou-jp/draftkeep/actions/workflows/ci.yml)
[![License: BSD-3-Clause](https://img.shields.io/badge/license-BSD--3--Clause-blue.svg)](LICENSE)

**書きかけのフォームを自動で保存し、あとから戻せる JavaScript ライブラリ**

[English](README.en.md) ・ [説明ページ・デモ](https://monou-jp.github.io/draftkeep/) ・ [使用例](https://monou-jp.github.io/draftkeep/#examples) ・ [変更履歴](CHANGELOG.md)

![DraftKeep](docs/img/og.jpg)

ブラウザが落ちたとき、誤ってタブを閉じたとき、ログインが切れたときに、入力内容を戻せます。日報や報告書・申請書のような長いフォーム向けです。共有端末での使用を考え、利用者ごとの分離と保存期限を備えています。

## こんなときに

- 長い報告書を書いている途中で、ログインが切れてしまう
- 誤ってタブを閉じ、日報を最初から書き直した
- 共有の端末で、ほかの人の下書きが出ないようにしたい
- 今あるフォームに、サーバー側を変えずに下書き保存を後付けしたい

## 特徴

- `data-draftkeep="保存名"` を付けるだけで動く。依存ライブラリなし、1ファイル（圧縮版 約12KB）
- 入力が止まったとき・タブを切り替えたとき・ページを離れるときに自動で保存
- 戻す前に確認を出すので、ほかの内容と勝手に混ざらない（自動で戻す・独自の画面から戻すことも可能）
- 決める前に入力を始めても、前回の下書きは消えない（最大3つまで選べる）
- パスワード・カード番号・ワンタイムコード・ファイル・hidden 項目は保存しない
- 利用者IDを渡せば、同じ端末でも人ごとに分かれる。保存期限を過ぎたものは自動で消える
- チェックボックス・ラジオ・複数選択・明細行を増やすフォームに対応
- 未送信で離れるときの確認、保存時刻の表示、日本語・英語の表示
- サーバーには何も送らない。CSP（nonce）にも対応

| 前回の下書きがあるとき | 戻したあと |
|---|---|
| ![確認バー](docs/img/bar.png) | ![戻したあと](docs/img/restored.png) |

## インストール

### 1. ファイルを置く（おすすめ）

[`dist/draftkeep.min.js`](dist/draftkeep.min.js) をダウンロードして、サイトの中に置きます。

```html
<script src="/js/draftkeep.min.js" defer></script>
```

### 2. CDN

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/draftkeep@1.1.0/dist/draftkeep.min.js" defer></script>
```

業務システムや、外部に接続できない環境では、ファイルを置く方法を使ってください。

### 3. npm（バンドラーを使う場合）

```sh
npm install github:monou-jp/draftkeep#v1.1.0
```

```js
import DraftKeep from 'draftkeep';   // 読み込んだ時点で form[data-draftkeep] を探して動きます
```

型定義（`dist/draftkeep.d.ts`）が付いています。

## 使い方

```html
<form data-draftkeep="nippo" data-draftkeep-user="1024" data-draftkeep-ttl="12h" method="post">
  <textarea name="report"></textarea>
  <button>送信</button>
</form>
<p data-draftkeep-status="nippo"></p>   <!-- 保存時刻を出す場所（なくてもよい） -->
<script src="draftkeep.min.js" defer></script>
```

1. 入力すると、ブラウザに自動で保存します。
2. ページを閉じても、次に開いたときにフォームの上に「続きから入力する」が出ます。
3. 送信すると、下書きを消します。

> **保存名は画面ごとに変えてください。** 編集画面なら `nippo-125` のように、編集対象のIDを含めます。
> **共有端末では `data-draftkeep-user` を必ず指定してください。**

## 指定できる項目

form の属性で指定します。サイト全体の既定値は `window.DRAFTKEEP_CONFIG = { … }` で、JavaScript から付けるときは `DraftKeep.mount(form, { … })` で指定できます。

| 属性 | オプション名 | 既定値 | 内容 |
|---|---|---|---|
| `data-draftkeep` | `key` | なし | 保存名。画面ごとに変える |
| `data-draftkeep-user` | `user` | なし | 利用者ID。**共有端末では必ず指定する** |
| `data-draftkeep-ttl` | `ttl` | `24h` | 保存期限（`30m` / `12h` / `7d`） |
| `data-draftkeep-storage` | `storage` | `local` | `session` にするとタブを閉じたときに消える |
| `data-draftkeep-restore` | `restore` | `ask` | `ask`: 確認を出す / `auto`: 自動で戻す / `manual`: JavaScript から戻す |
| `data-draftkeep-clear` | `clear` | `submit` | `success`: 送信時には消さず、完了ページで消す |
| `data-draftkeep-warn` | `warn` | `false` | 付けると、未送信で離れるときに確認する |
| `data-draftkeep-exclude` | `exclude` | なし | 保存しない欄の CSS セレクタ |
| `data-draftkeep-delay` | `delay` | `600` | 入力が止まってから保存するまでのミリ秒 |
| `data-draftkeep-lang` | `lang` | `ja` | 表示の言語（`ja` / `en`） |
| — | `text` | — | 文言の一部を差し替える（例 `{ discard: '破棄' }`） |
| — | `css` | `true` | `false` で確認バーの CSS を差し込まない |
| — | `nonce` | script の nonce | CSP 用。差し込む `<style>` に付ける nonce |
| — | `autoInit` | `true` | `DRAFTKEEP_CONFIG` でのみ。`false` で自動で動かさない |
| — | `onSave` / `onRestore` / `onBeforeRestore` / `onError` | — | コールバック |

欄に付ける属性:

| 属性 | 付ける場所 | 内容 |
|---|---|---|
| `data-draftkeep-ignore` | 欄・囲み | その欄、またはその中の欄を保存しない |
| `data-draftkeep-status="保存名"` | 任意の要素 | 保存時刻・状態を表示する。`data-state` に `saved` / `restored` / `error` が入る |
| `data-draftkeep-clear="保存名"` | 完了ページの要素 | そのページを開いたときに下書きを消す（`data-draftkeep-user` も合わせる） |

## JavaScript から使う

```js
const d = DraftKeep.get('#form');   // 見つからなければ null
d.save();          // 今すぐ保存
d.hasDraft();      // 戻せる下書きがあるか
d.drafts();        // [{ at, fields }]（0 が最新）
d.restore(0);      // 戻す → { at, missing }
d.discard();       // 前回の下書きを使わない
d.clear();         // 下書きを消す（fetch で送信したときは、成功後に呼ぶ）
d.destroy();       // 監視をやめる

DraftKeep.mount(form, { key: 'memo', user: 1024, ttl: '2h' });
DraftKeep.clearAll('1024');        // ログアウト時に、その人の下書きを消す
DraftKeep.init(container);         // あとから追加した form[data-draftkeep] を動かす

// 明細行を増やすフォームでは、戻す前に行を用意する
form.addEventListener('draftkeep:beforerestore', e => addRowsFor(e.detail.fields));
```

### イベント

form から発生し、バブリングします。

| イベント | detail | いつ |
|---|---|---|
| `draftkeep:save` | `{ at }` | 保存したとき |
| `draftkeep:beforerestore` | `{ fields, at }` | 戻す直前 |
| `draftkeep:restore` | `{ at, missing }` | 戻したとき |
| `draftkeep:discard` | `{}` | 「使わない」を選んだとき |
| `draftkeep:clear` | `{}` | 下書きを消したとき |
| `draftkeep:error` | `{ error }` | 保存できなかったとき |

### よくある組み合わせ

**fetch で送信する画面** — 送信イベントで `preventDefault()` すると、DraftKeep は下書きを消しません。成功したときに `clear()` を呼んでください（[例](https://monou-jp.github.io/draftkeep/examples/fetch.html)）。

**送信エラーで画面が戻る可能性がある画面** — `data-draftkeep-clear="success"` にして、完了ページに `<div data-draftkeep-clear="nippo" data-draftkeep-user="1024"></div>` を置きます（[例](https://monou-jp.github.io/draftkeep/examples/success.html)）。

**英語の画面** — `data-draftkeep-lang="en"`。確認バーの色は CSS 変数 `--draftkeep-bg` / `--draftkeep-line` / `--draftkeep-fg` で変えられます（[例](https://monou-jp.github.io/draftkeep/examples/english.html)）。

ほかの例: [明細行](https://monou-jp.github.io/draftkeep/examples/rows.html) ・ [共有端末](https://monou-jp.github.io/draftkeep/examples/shared.html) ・ [戻す画面を自分で作る](https://monou-jp.github.io/draftkeep/examples/manual.html)

## 注意点

- **下書きは暗号化されず、その端末のブラウザに残ります。** 病名や相談内容などを扱う画面では、対象の欄を `data-draftkeep-ignore` で外すか、`storage="session"` と短い期限を使ってください。導入先の情報管理の決まりも確認してください。
- 期限切れの削除は、DraftKeep を読み込むページを開いたときに行います。開かなければ端末に残ります。ログアウト時の `clearAll()` も使ってください。
- 同じ画面を2つのタブで開くと、後から保存したほうが残ります。
- `type="hidden"` は保存しません（CSRFトークンの古い値を戻さないため）。
- `form.submit()` で送信すると submit イベントが起きないため、下書きは消えません。`requestSubmit()` を使うか、`clear()` を呼んでください。
- Content Security Policy で `style-src 'unsafe-inline'` を許していない場合は、`<script nonce="…">` で読み込むか、`css: false` にして確認バーの CSS を自分で書いてください。

詳しくは [SECURITY.md](SECURITY.md) を参照してください。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## ファイル構成

```
src/          ソース（draftkeep.js・型定義）
dist/         配布用（npm run build で作る）
docs/         GitHub Pages（説明ページ・デモ・使用例）
test/         テスト
scripts/      ビルド
```

## 開発

```sh
npm install
npm run build   # dist/ と docs/ の JS を作る
npm test        # テスト（Node.js 20 以降）
```

詳しくは [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)

説明ページの写真: [Vitaly Gariev](https://unsplash.com/@silverkblack) / [Unsplash](https://unsplash.com/photos/person-typing-on-a-laptop-at-a-wooden-desk-tnikNZcsQjk)（Unsplash License）
