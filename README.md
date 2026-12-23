# DraftKeep

**書きかけのフォームを自動で保存し、あとから戻せるライブラリ**

ブラウザが落ちたとき、誤って閉じたとき、ログインが切れたときに、入力内容を戻せます。日報や報告書のような長いフォーム向けです。共有端末での使用を考え、利用者ごとの分離と保存期限を備えています。

![前回の下書きがあるときの表示](docs/img/bar.png)

## こんなときに

- 長い報告書を書いている途中で、ログインが切れてしまう
- 誤ってタブを閉じ、日報を最初から書き直した
- 共有の端末で、ほかの人の下書きが出ないようにしたい
- 今あるフォームに、下書き保存を後付けしたい

## デモ・マニュアル

[https://monou-jp.github.io/draftkeep/](https://monou-jp.github.io/draftkeep/)

手元で確認する場合は、`docs/index.html` をブラウザで開いてください。

## 特徴

- `data-draftkeep="保存名"` を付けるだけで動く
- 戻す前に確認を出すので、他の内容と勝手に混ざらない
- 決める前に入力を始めても、前回の下書きは消えない
- パスワード・カード番号・ワンタイムコード・ファイルは保存しない
- 保存期限を過ぎた下書きは、次にページを開いたときに消す
- 利用者IDを渡せば、同じ端末でも人ごとに分かれる
- 離れるときの確認、保存時刻の表示にも対応
- 依存ライブラリなし、1ファイル（圧縮版は約10KB）

## 使い方の流れ

![使い方の流れ](docs/img/flow.svg)

## 使い方

```html
<form data-draftkeep="nippo" data-draftkeep-user="1024" data-draftkeep-ttl="12h" method="post">
  <textarea name="report"></textarea>
  <button>送信</button>
</form>
<p data-draftkeep-status="nippo"></p>
<script src="draftkeep.js" defer></script>
```

圧縮版を使う場合は、`draftkeep.min.js` に読み替えてください。

CDN から読み込む場合:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/draftkeep@1.0.0/draftkeep.min.js" defer></script>
```

## 指定できる項目

| 指定 | 既定値 | 内容 |
|---|---|---|
| `data-draftkeep` | なし | 保存名。画面ごとに変える（編集画面なら `nippo-125` のようにIDを含める） |
| `data-draftkeep-user` | なし | 利用者ID。**共有端末では必ず指定する** |
| `data-draftkeep-ttl` | `24h` | 保存期限（`30m` / `12h` / `7d`） |
| `data-draftkeep-storage` | `local` | `session` にするとタブを閉じたときに消える |
| `data-draftkeep-restore` | `ask` | `auto`: 自動で戻す / `manual`: APIから戻す |
| `data-draftkeep-clear` | `submit` | `success`: 送信時には消さず、完了ページで消す |
| `data-draftkeep-warn` | `false` | 付けると、未送信で離れるときに確認する |
| `data-draftkeep-exclude` | なし | 保存しない欄のセレクタ |
| `data-draftkeep-ignore`（欄・囲み） | なし | その中の欄を保存しない |

## JavaScript から使う

```js
const d = DraftKeep.get('#form');
d.save(); d.restore(); d.discard();
d.clear();                       // fetch で送信したときは、成功後に呼ぶ

DraftKeep.clearAll('1024');      // ログアウト時に、その人の下書きを消す

// 明細行を増やすフォームでは、戻す前に行を用意する
form.addEventListener('draftkeep:beforerestore', e => addRowsFor(e.detail.fields));
```

送信エラーで画面が戻る可能性がある場合は `data-draftkeep-clear="success"` にして、完了ページに `<div data-draftkeep-clear="nippo" data-draftkeep-user="1024"></div>` を置いてください。

## 注意点

- **下書きは暗号化されず、その端末のブラウザに残ります。** 病名や相談内容などを扱う画面では、対象の欄を `data-draftkeep-ignore` で外すか、`storage="session"` と短い期限を使ってください。導入先の情報管理の決まりも確認してください。
- 期限切れの削除は、DraftKeep を読み込むページを開いたときに行います。開かなければ端末に残ります。
- 同じ画面を2つのタブで開くと、後から保存したほうが残ります。
- `type="hidden"` は保存しません（CSRFトークンの古い値を戻さないため）。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## テスト

```
npm test
```

Node.js 18 以降で動きます。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
