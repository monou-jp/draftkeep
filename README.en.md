# DraftKeep

**Autosave unfinished forms in the browser and restore them later.**

[日本語](README.md) ・ [Docs & demo](https://monou-jp.github.io/draftkeep/) ・ [Changelog](CHANGELOG.md)

DraftKeep keeps what users type into a form, so they can continue after a browser crash, an accidentally closed tab, or an expired login. It is built for long forms such as daily reports and applications, and it works on shared computers by separating drafts per user and expiring them.

- Add `data-draftkeep="name"` to a form. No dependencies, one file (about 12 KB minified)
- Saves automatically when typing stops, when the tab is hidden, and when the page is left
- Asks before restoring, so drafts never mix silently with new input (auto and manual modes available)
- Never stores passwords, card numbers, one-time codes, files or hidden inputs
- Per-user separation and expiry; nothing is sent to a server
- Checkboxes, radios, multi-selects and dynamic rows
- Japanese and English UI, CSP nonce support, TypeScript types

## Install

```html
<!-- self-hosted (recommended) -->
<script src="/js/draftkeep.min.js" defer></script>

<!-- or CDN -->
<script src="https://cdn.jsdelivr.net/gh/monou-jp/draftkeep@1.1.0/dist/draftkeep.min.js" defer></script>
```

```sh
npm install github:monou-jp/draftkeep#v1.1.0
```

## Usage

```html
<form data-draftkeep="report" data-draftkeep-user="1024" data-draftkeep-ttl="12h" data-draftkeep-lang="en" method="post">
  <textarea name="body"></textarea>
  <button>Send</button>
</form>
<p data-draftkeep-status="report"></p>
<script src="draftkeep.min.js" defer></script>
```

Use a different key per screen (e.g. `report-125` for an edit page), and **always set `data-draftkeep-user` on shared computers**.

## Options

| Attribute | Option | Default | Description |
|---|---|---|---|
| `data-draftkeep` | `key` | — | Storage name |
| `data-draftkeep-user` | `user` | — | User ID |
| `data-draftkeep-ttl` | `ttl` | `24h` | Expiry (`30m` / `12h` / `7d`) |
| `data-draftkeep-storage` | `storage` | `local` | `session` to drop drafts when the tab closes |
| `data-draftkeep-restore` | `restore` | `ask` | `ask` / `auto` / `manual` |
| `data-draftkeep-clear` | `clear` | `submit` | `success`: keep on submit, clear on the completion page |
| `data-draftkeep-warn` | `warn` | `false` | Warn before leaving with unsent input |
| `data-draftkeep-exclude` | `exclude` | — | CSS selector of fields not to save |
| `data-draftkeep-delay` | `delay` | `600` | Debounce in ms |
| `data-draftkeep-lang` | `lang` | `ja` | `ja` / `en` |
| — | `text` | — | Override messages |
| — | `css` | `true` | `false` to skip injecting the bar's CSS |
| — | `nonce` | script's nonce | CSP nonce for the injected `<style>` |

Global defaults: `window.DRAFTKEEP_CONFIG = { … }` (also accepts `autoInit: false`).
Field-level: `data-draftkeep-ignore` on a field or container excludes it.

## API

```js
const d = DraftKeep.get('#form');
d.save(); d.hasDraft(); d.drafts(); d.restore(0); d.discard(); d.clear(); d.destroy();
DraftKeep.mount(form, { key: 'memo', user: 1024 });
DraftKeep.clearAll('1024');   // on logout
```

Events (bubbling, from the form): `draftkeep:save`, `draftkeep:beforerestore`, `draftkeep:restore`, `draftkeep:discard`, `draftkeep:clear`, `draftkeep:error`.

## Security notes

Drafts are stored **unencrypted** in the user's browser. Exclude sensitive fields with `data-draftkeep-ignore`, or use `storage="session"` with a short TTL. See [SECURITY.md](SECURITY.md) (Japanese).

## License

[BSD 3-Clause](LICENSE) — © 2026 [monou-jp](https://monou.jp)
