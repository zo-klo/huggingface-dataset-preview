# Chrome Web Store listing — Dataset Card Preview

Version 0.1.6 · Updated December 4, 2026

[Developer Dashboard draft](https://chrome.google.com/webstore/devconsole/cf4613a5-d2bf-4bc2-ad72-fc24355a8ce5/gaoolonfnhkghllebdginlmbaeliciej/edit)

## Store listing

- Name: Dataset Card Preview
- Short description: See dataset documentation and metadata on hover or keyboard focus.
- Category: Developer Tools
- Language: English
- Single purpose: Preview public dataset documentation and metadata while browsing Hugging Face.
- Support and privacy contact: zfrazerklo@gmail.com

Preview dataset descriptions on Hugging Face as you browse.

Hover over a dataset link or focus it with Tab to see an excerpt from its documentation. The preview shows task, language, license, size, and publisher tags when available. Tab into the preview to scroll it with the keyboard, or press Escape to close it.

Use the toolbar menu to pause previews or clear the local cache. Previews use public documentation and require no API key. Dataset Card Preview is an independent extension.

## Assets

- Upload package: `store-assets/dataset-card-preview-0.1.6.zip`
- Store icon: `icons/icon-128.png` (128 × 128)
- Screenshot: `store-assets/dataset-preview-1280x800.jpg` (1280 × 800)

## Privacy and permissions

- Storage: Saves the user's preview preference and caches public dataset excerpts and metadata on the device so repeat previews load faster.
- Hugging Face host access and content script: Finds dataset links and displays previews on Hugging Face. Requests public documentation from Hugging Face for the dataset being previewed.
- Remote code: All executable code ships in the extension package.
- Data disclosure: Previewed dataset identifiers are stored locally and sent to Hugging Face when documentation must be fetched. Disclose this as browsing activity under Web history. Public excerpts and metadata are cached locally. The developer receives no telemetry and does not sell data, use it outside the extension's single purpose, or use it for credit or lending.
- Privacy policy: See [PRIVACY.md](PRIVACY.md).

## Reviewer instructions

Open https://huggingface.co/datasets?search=TinyStories and hover over roneneldan/TinyStories until a preview opens. Focus the link using Tab and Tab again after the preview appears to enter it. Escape closes it. The toolbar menu can disable previews or clear the local cache.

## Version history

- 0.1.6: First store package with independent branding and icons.
- 0.1.5: Include dataset metadata and the footer in the preview description exposed to screen readers.
- 0.1.4: Fix pointer dismissal, close-button visibility behavior, and switching between hovered cards.
- 0.1.3: Expose the excerpt as the preview's accessible description and announce it if it loads while focus is inside.
- 0.1.2: Previews prefer descriptive sections and support keyboard scrolling and focus return.
- 0.1.1: Fetch only fields needed for previews and use the opening portion of long READMEs.
- 0.1.0: Personal prototype with README excerpts and metadata previews.
