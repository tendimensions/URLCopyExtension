# Clean URL Copy

A lightweight browser extension (Manifest V3) that copies the current page URL to your clipboard in three forms: fully cleaned, first query parameter only, or exactly as it is.

## Example

Given `https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL123#frag`:

| Mode | Copied URL |
|---|---|
| Clean URL | `https://www.youtube.com/watch` |
| First parameter only | `https://www.youtube.com/watch?v=dQw4w9WgXcQ` |
| Full URL | `https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL123#frag` |

## Features

- Three copy modes, each previewed in the popup before you copy
- Reload icon next to the clean URL to reload the tab with the query string stripped
- Visual confirmation ("Copied!") after copying
- No background service worker — zero idle resource use
- No data leaves your browser

## Installation (Chrome / Edge / Brave)

1. Clone or download this repository.
2. Generate the icons (first time only):
   ```bash
   node generate-icons.js
   ```
3. Open your browser and navigate to `chrome://extensions` (or `edge://extensions`).
4. Enable **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the root folder of this repository.
6. The extension icon appears in your toolbar. Click it to copy the clean URL.

## Installation (Firefox)

1. Navigate to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json` from this folder.

> **Note:** Firefox temporary add-ons are removed on browser restart.

### Permanent install (signed, unlisted)

Release Firefox only installs Mozilla-signed extensions. Signing as "unlisted" does not publish anything on addons.mozilla.org.

1. Sign in at [addons.mozilla.org](https://addons.mozilla.org/developers/addon/api/key/) and generate API credentials (JWT issuer and secret).
2. Run `npm install`, then sign:
   ```bash
   WEB_EXT_API_KEY=<issuer> WEB_EXT_API_SECRET=<secret> npm run sign:firefox
   ```
3. Open the signed `.xpi` from `dist/firefox/` in Firefox (File > Open File, or drag it onto a window) and accept the install prompt.

Bump `version` in `manifest.json` before each re-sign; AMO rejects a version it has already signed. Firefox ignores the Chrome `update_url`, so updates are installed by opening the new `.xpi`.

## Project Structure

```
URLCopyExtension/
├── manifest.json        # Extension manifest (MV3)
├── popup.html           # Toolbar popup UI
├── popup.css            # Popup styles
├── popup.js             # Popup logic - builds the URL variants, copies, reloads
├── generate-icons.js    # Node script to regenerate placeholder icons
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## How It Works

`popup.js` uses `chrome.tabs.query` to get the active tab URL, then passes it through the browser-native `URL` constructor:

```js
function getCleanUrl(fullUrl) {
  const url = new URL(fullUrl);
  return url.origin + url.pathname;
}

function getFirstParamUrl(fullUrl) {
  const url = new URL(fullUrl);
  const first = url.search.replace(/^\?/, "").split("&")[0];
  if (!first) return null;
  return url.origin + url.pathname + "?" + first;
}
```

`url.origin` gives `https://example.com` and `url.pathname` gives `/results`, so the query string (`?…`) and fragment (`#…`) are naturally excluded. The first-parameter mode adds back only the leading `key=value` pair, which is what keeps a YouTube `?v=` link working. When the page has no query string that mode is disabled.

## Permissions

| Permission | Reason |
|---|---|
| `activeTab` | Read the URL of the currently active tab when the popup is opened |
| `clipboardWrite` | Write the clean URL to the system clipboard |

## Customization

- **Icons:** Replace the files in `icons/` with your own 16×16, 48×48, and 128×128 PNG artwork.
- **Keep the fragment (`#…`) too?** Change `getCleanUrl` to `return url.origin + url.pathname + url.hash;`.
- **Include the query string selectively?** Manipulate `url.searchParams` in `popup.js` before building the output string.

## License

MIT
