# 変更履歴

この形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に沿っています。

## [1.1.0] - 2026-12-24

### 追加

- 英語表示（`data-draftkeep-lang="en"`）と、文言の差し替え（`text` オプション）
- CSP 対応: `nonce` オプション。省略時は読み込んだ `<script>` の nonce を使う
- `css: false` で、確認バーの CSS を差し込まないようにできる
- `drafts()` / `hasDraft()`: `restore="manual"` で独自の画面を作るための API
- イベント `draftkeep:discard` / `draftkeep:clear` / `draftkeep:error`
- TypeScript の型定義（`dist/draftkeep.d.ts`）
- 使用例のページ（`docs/examples/`）

### 修正

- 保存領域の内容を検証せずに使っていた。形の違う内容は捨てるようにした
- 古い下書きの保存期限が、保存のたびに延びていた。下書きごとの保存時刻から数えるようにした
- 画面の欄の種類が変わったとき、チェックボックスの `value` を書き換えてしまうことがあった
- 同じ `value` のチェックボックスが並ぶ明細行で、違う行にチェックを戻すことがあった
- `DraftKeep.get()` が、見つからないときに例外を出していた。`null` を返すようにした
- 1つのフォームの設定ミス（期限の書き間違いなど）で、ほかのフォームも動かなくなっていた
- 保存期限に `0h` や負の数を指定できていた
- `data-draftkeep-delay` に数でない値を指定すると、すぐに保存していた

### 変更

- ファイルの配置を `src/`（ソース）と `dist/`（配布用）に分けた
- CDN の URL が `…/dist/draftkeep.min.js` になった（1.0.0 の URL はそのまま使えます）

## [1.0.0] - 2026-12-23

- 最初の公開

[1.1.0]: https://github.com/monou-jp/draftkeep/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/monou-jp/draftkeep/releases/tag/v1.0.0
