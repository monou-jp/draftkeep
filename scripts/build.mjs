// src/ から dist/ を作り、GitHub Pages 用に docs/ へもコピーする
//   npm run build
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { minify } from 'terser';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(await readFile(root + 'package.json', 'utf8'));
const src = await readFile(root + 'src/draftkeep.js', 'utf8');

const m = /VERSION = '([^']+)'/.exec(src);
if (!m || m[1] !== pkg.version || !src.includes(`DraftKeep v${pkg.version} `)) {
    console.error(`バージョンが package.json (${pkg.version}) と src/draftkeep.js で一致しません`);
    process.exit(1);
}

const banner = `/*! DraftKeep v${pkg.version} | (c) 2026 monou-jp (https://monou.jp) | BSD-3-Clause */`;
const min = await minify(src, { compress: { passes: 2 }, mangle: true, format: { preamble: banner, comments: false } });

await mkdir(root + 'dist', { recursive: true });
await writeFile(root + 'dist/draftkeep.js', src);
await writeFile(root + 'dist/draftkeep.min.js', min.code + '\n');
await copyFile(root + 'src/draftkeep.d.ts', root + 'dist/draftkeep.d.ts');
for (const f of ['draftkeep.js', 'draftkeep.min.js']) await copyFile(root + 'dist/' + f, root + 'docs/' + f);

const kb = (Buffer.byteLength(min.code) / 1024).toFixed(1);
console.log(`dist/draftkeep.min.js ${kb} KB`);
