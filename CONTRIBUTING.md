# 開発に参加する

不具合の報告・提案・プルリクエストを歓迎します。

## 準備

```sh
git clone https://github.com/monou-jp/draftkeep.git
cd draftkeep
npm install
```

Node.js 20 以降が必要です（ライブラリ自体はブラウザで動き、Node.js はビルドとテストにだけ使います）。

## ファイルの配置

| 場所 | 内容 |
|---|---|
| `src/draftkeep.js` | ソース。**編集するのはここだけ** |
| `src/draftkeep.d.ts` | 型定義 |
| `dist/` | 配布用（`npm run build` で作る。CDN から読まれるのでコミットする） |
| `docs/` | GitHub Pages（説明ページ・デモ・使用例）。`docs/draftkeep*.js` は生成物 |
| `test/` | テスト（Node.js の test runner + jsdom） |
| `scripts/build.mjs` | ビルド |

## 手順

```sh
npm run build   # dist/ と docs/ の JS を作り直す
npm test        # テスト
```

`docs/index.html` をブラウザで直接開くと、デモを試せます。

## 方針

- 依存ライブラリを増やさない。ブラウザ向けのコードは ES5 の範囲で書く（ビルドなしで読み込めるように）
- 圧縮版が大きくなりすぎないようにする
- 入力内容を守ることを最優先にする。迷ったら「消さない・勝手に混ぜない」ほうを選ぶ
- 保存してはいけない情報（パスワードなど）を保存する変更は受け付けない

## リリース

1. `package.json` と `src/draftkeep.js` の版を上げる（2か所: 先頭のコメントと `VERSION`）
2. `CHANGELOG.md` を書く
3. `npm run build && npm test`
4. コミットして、`v1.2.3` の形でタグを付けて push する
5. 必要なら `npm publish`
