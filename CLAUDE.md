# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Clean URL Copy", a Manifest V3 browser extension (Chrome/Edge/Brave and Firefox). The whole runtime is a toolbar popup: `popup.html` + `popup.css` + `popup.js`. There is no background service worker, no content script, no storage, and no network calls. Permissions are only `activeTab` and `clipboardWrite`.

`popup.js` reads the active tab URL with `chrome.tabs.query`, derives variants with the native `URL` constructor (clean = `origin + pathname`, first-param = clean + first `key=value`, root = `origin + "/"`), and either copies one to the clipboard or reloads the tab via `chrome.tabs.update`. The same file runs on Firefox through its `chrome.*` compatibility namespace.

## Commands

There is no test suite and no JS linter. Dev loop is: edit, then reload the unpacked extension in `chrome://extensions` / `edge://extensions` (or `about:debugging` in Firefox).

```bash
npm install                 # web-ext and crx3 (dev only)
npm run lint:firefox        # web-ext lint against the runtime files
npm run keygen              # create/reuse key.pem, print manifest "key" and extension ID
npm run build               # dist/unpacked/, dist/update.xml, dist/clean-url-copy.crx
WEB_EXT_API_KEY=... WEB_EXT_API_SECRET=... npm run sign:firefox   # unlisted AMO signing -> dist/firefox/*.xpi
```

## Distribution model (read before touching manifest.json or scripts/)

The extension is not on any store. It ships two ways:

- **Chromium (Edge):** a self-signed CRX hosted at `https://mcp.tendimensions.com/extensions/clean-url-copy/` and force-installed via the Windows `ExtensionInstallForcelist` policy. Full procedure in `PACKAGING.md`.
- **Firefox:** signed as an unlisted add-on on AMO with `web-ext sign`.

Invariants that follow from that:

- `manifest.json` `key` pins the extension ID (`ihdekpgchlilbjboecfaemcllaadhaol`) so unpacked and CRX builds match. It is derived from `key.pem`, which is gitignored and must never be committed.
- `manifest.json` `update_url` must equal `${UPDATE_BASE}/update.xml`. `scripts/build.js` refuses to build otherwise. This guards against an off-store install that can never auto-update (a bug the sibling `CustomAddBookmark` repo hit).
- Bump `version` in **both** `manifest.json` and `package.json` before each release. AMO rejects a version it has already signed, and Edge only updates when `update.xml` advertises a newer version.
- `scripts/build.js` ships only the files in its `RUNTIME` list. A new runtime file must be added there and must not be caught by the `--ignore-files` globs in the `lint:firefox` / `sign:firefox` scripts (which exclude every root `*.js` except `popup.js`).
## Gotchas

- `package.json` sets `"type": "module"`, so the CommonJS icon tool is named `resize-icons.cjs`. It regenerates `icons/icon{16,48,128}.png` from `icons/logo_source.png`.
- Root-level non-runtime files (`*.md`, `LICENSE`, `docs/`, `*.cjs`) must stay in the `--ignore-files` globs, or they ship in the Firefox package.
- The repo is public. Keep personal hosting details (SSH hosts, server paths) out of committed docs.
