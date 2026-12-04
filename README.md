# Hugging Face Dataset Preview

A personal Chrome extension that previews a dataset's public documentation when you hover over its link or focus it with the keyboard. No build step, API key, or hosted service is needed.

## Install in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode** in the upper right.
3. Choose **Load unpacked** and select this folder (the folder containing `manifest.json`).
4. Open or reload <https://huggingface.co/datasets>.
5. Hover over a dataset for a moment, or use **Tab** to focus its link.

Move the pointer into the preview to keep reading. With the keyboard, wait for the preview to appear, then press **Tab** to focus it. Use **Up/Down** or **Page Up/Page Down** to scroll. Keep tabbing to continue through results, or press **Escape** to close the preview and return to its dataset link. Clicking the original link still opens the dataset. The toolbar popup lets you disable previews or clear the cache. After changing the extension's files, click **Reload** on its extension card, then reload the Hugging Face tab.

Chrome 116 or later is required. Current Chrome is recommended. No remote GitHub repository has been created; this folder is its own local Git repository.

## What this prototype shows

- A short excerpt from the dataset README, with a metadata-description fallback.
- Task categories, languages, license identifiers, and size categories when documented.
- Publisher-provided tags, when available.
- Explicit missing-documentation and request-error messages.

The extension shows an excerpt from the publisher's documentation. Within the first 300 KB of the README, it prefers prose under headings such as Dataset Description, Overview, or Use Cases. Otherwise it uses an early prose paragraph, with sections like Specifications and Installation given lower priority. Publisher tags appear when available.

The preview works on dataset links throughout Hugging Face, including dynamically inserted search results. Legacy single-name repositories are supported. The extension leaves links that already have native interest previews alone. It does not authenticate to gated/private datasets and does not inspect or download dataset records.

## Data flow and privacy

The extension's service worker fetches public dataset metadata from `https://huggingface.co/api/datasets/{id}` and the README pinned to the returned repository revision. Requests omit cookies. There are no third-party AI requests, analytics, or API keys. Hugging Face receives ordinary network requests for datasets you preview.

Results are saved in local Chrome extension storage for 24 hours, with an approximate cap of 200 entries. Transient README errors are not cached. Hover requests have a short delay; active requests for the same ID are deduplicated. Storage is local and not synced. The toolbar can clear it.

Permissions are limited to `storage` and access to `huggingface.co`. A content script on Hugging Face adds the preview; other websites are untouched. Cross-origin requests run in the service worker. Remote strings are rendered as text, never injected as HTML.

## Development

The extension itself has **no runtime dependencies**. Playwright is only a development dependency.

```sh
npm ci
npm test
npm run test:browser
npm run test:live
```

The browser smoke check uses a separately launched, headless installation of Google Chrome at the standard macOS path. It runs the actual content script against a controlled page with a mocked Chrome messaging/storage bridge; it does not prove that an unpacked extension has been installed into your browser. Worker tests separately exercise request validation, caching, revision pinning, and HTTP errors.

The optional live check requires internet access. It uses an actual Hugging Face listing, actual worker code, and live metadata/README requests, with a test messaging bridge. On 2026-12-02, all six unit/worker checks, the browser interaction checks, and the live TinyStories check passed. Screenshots are written to `test-results/` (ignored by Git).

Files:

- `manifest.json`: Manifest V3 permissions and entry points.
- `content.js`: style-isolated hover/focus preview and dynamic-link discovery.
- `background.js`: bounded public-documentation fetches and local cache.
- `preview.js`: pure excerpt/metadata extraction.
- `popup.*`: enable/disable and cache controls.

## Optional AI phase

Keep the instant metadata preview and add a cached summarization stage returning a subject sentence, what one record represents, and a few subject keywords. Send only README/metadata initially; mark inferred fields, require explicit unknowns, and treat README content as untrusted input rather than model instructions. Cache by dataset ID, revision, model, and prompt version. For a distributed extension, keep the developer's model-provider key on a backend with usage limits. Never ship a shared secret in extension code.

Try the documentation-only version on a varied set of datasets before deciding whether precomputed summaries or live model calls improve it enough to justify the extra setup.
