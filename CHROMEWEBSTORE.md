# Store preparation — not published

Version: 0.1.0 · Updated: 2026-12-02

This is currently an unpacked personal prototype. No store submission has been made. A public release would need final icons, screenshots, compatibility/accessibility review, and a hosted privacy policy.

## Listing draft

**Name:** Hugging Face Dataset Preview

**Short description:** See dataset documentation and metadata on hover or keyboard focus.

**Features:** Documentation excerpts; language, task, license and size metadata; publisher tags; local caching; keyboard support; enable/disable toggle; clear cache. No API key needed. Not affiliated with Hugging Face.

## Permissions justification

- `storage`: Save the enable/disable preference and cache public documentation previews locally for 24 hours.
- `https://huggingface.co/*` host access: Fetch public dataset metadata and READMEs from Hugging Face.
- Content script on `https://huggingface.co/*`: Identify dataset links on listing, search, collection and other Hub pages and display previews. No other site access is requested.

## Privacy and data use

No analytics, ads, third-party AI services, account authentication, or developer-operated backend. Hugging Face receives requests for public documentation for links previewed by the user; requests omit cookies. Dataset IDs and extracted public documentation are cached in local extension storage. No dataset records are downloaded. The popup clears cached previews. No API credentials are collected.

## Version history

- 0.1.0: Personal prototype with public README excerpts and metadata previews.
