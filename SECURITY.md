# セキュリティ

## 対応している版

| 版 | 対応 |
|---|---|
| 1.1.x | ○ |
| 1.0.x | 1.1 への更新をおすすめします |

## 報告のしかた

セキュリティ上の問題は、公開の Issue に書かずに、GitHub の
[Private vulnerability reporting](https://github.com/monou-jp/draftkeep/security/advisories/new)
から報告してください。再現手順と、影響がおよぶ範囲を書いてもらえると助かります。

## DraftKeep の安全設計

DraftKeep は、入力内容を **利用者のブラウザ（localStorage / sessionStorage）に暗号化せずに** 保存します。
サーバーには何も送りません。導入する前に、次の点を確認してください。

### 保存しないもの

- `type="password" / "hidden" / "file"` の欄
- `autocomplete` が `cc-*`（カード情報）・`one-time-code`・`current-password`・`new-password` の欄
- `data-draftkeep-ignore` を付けた欄、またはその中の欄
- `data-draftkeep-exclude` のセレクタに合う欄

`type="hidden"` を保存しないのは、CSRF トークンなどの古い値を戻してしまわないためです。

### 共有端末での注意

- `data-draftkeep-user` に利用者 ID を必ず指定してください。指定しないと、同じ端末を使うほかの人に下書きが見えます。
- ログアウトのときに `DraftKeep.clearAll(利用者ID)` を呼んでください。
- 期限切れの下書きは、DraftKeep を読み込むページを開いたときに消えます。ページを開かなければ端末に残ります。
- 病名・相談内容・マイナンバーなどを扱う画面では、その欄を保存対象から外すか、`data-draftkeep-storage="session"` と短い期限を使ってください。

### XSS と保存内容の扱い

- 確認バーや保存時刻の表示は `textContent` で書き込み、HTML として解釈しません。
- 保存領域から読んだ内容は、形（種類・型）を確かめてから使います。形の違うものは捨てます。
- 画面に欄の種類が変わっていた場合（テキスト欄がチェックボックスになったなど）は、その欄を戻しません。

ただし、同じオリジンで XSS が起きた場合、攻撃者は保存領域を直接読めます。これは DraftKeep に限らず、Web Storage を使う仕組みすべてに当てはまります。

### Content Security Policy

確認バーの見た目のため、`<style id="draftkeep-css">` を 1 つ差し込みます。
`style-src` に `'unsafe-inline'` を許していないサイトでは、次のどちらかを使ってください。

- `<script src="draftkeep.min.js" nonce="…">` のように nonce を付けて読み込む（同じ nonce が CSS にも付きます）
- `window.DRAFTKEEP_CONFIG = { css: false }` にして、確認バーの CSS を自分のスタイルシートに書く
