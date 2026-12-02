/* Public documentation only. No dataset records or third-party services. */
importScripts('preview.js');

const TTL = 24 * 60 * 60 * 1000;
const pending = new Map(); // Only deduplicates active work; durable cache is in storage.

async function getText(url) {
  const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(12000) });
  if (!response.ok) {
    if (response.status === 404) return null;
    if (response.status === 401 || response.status === 403) throw new Error('This dataset needs authentication. Open its page to inspect it.');
    if (response.status === 429) throw new Error('Hugging Face is rate limiting requests. Please try again later.');
    throw new Error(`Hugging Face returned HTTP ${response.status}. Please try again.`);
  }
  // Bound memory even for an unusually large or malformed README/API response.
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = '', bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 300000) throw new Error('Documentation is too large for this preview. Open the dataset page.');
      result += decoder.decode(value, { stream: true });
    }
    return result + decoder.decode();
  } finally { await reader.cancel(); }
}

async function loadPreview(id) {
  const key = `preview:${id}`;
  const stored = (await chrome.storage.local.get(key))[key];
  if (stored && Date.now() - stored.savedAt < TTL) return { ...stored.data, cached: true };
  const path = id.split('/').map(encodeURIComponent).join('/');
  const raw = await getText(`https://huggingface.co/api/datasets/${path}`);
  if (!raw) throw new Error('Dataset not found. It may have moved or become private.');
  const metadata = JSON.parse(raw);
  const revision = encodeURIComponent(metadata.sha || 'main');
  let readme = null, warning = '';
  try { readme = await getText(`https://huggingface.co/datasets/${path}/raw/${revision}/README.md`); }
  catch (error) { warning = error.name === 'TimeoutError' ? 'Documentation request timed out.' : error.message; }
  const data = { ...HFPreview.buildPreview(id, metadata, readme), warning, fetchedAt: Date.now() };
  // Avoid caching transient documentation failures for a day.
  if (!warning) {
    const all = await chrome.storage.local.get(null);
    const entries = Object.entries(all).filter(([name]) => name.startsWith('preview:'));
    if (entries.length >= 200) {
      entries.sort((a, b) => a[1].savedAt - b[1].savedAt);
      await chrome.storage.local.remove(entries.slice(0, entries.length - 199).map(([name]) => name));
    }
    await chrome.storage.local.set({ [key]: { savedAt: Date.now(), data } });
  }
  return data;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'hf-preview:get') return;
  const origin = sender.url ? new URL(sender.url).origin : '';
  if (origin !== 'https://huggingface.co' || !HFPreview.validId(message.id)) {
    sendResponse({ error: 'Invalid dataset request.' }); return;
  }
  (async () => {
    try {
      const { enabled = true } = await chrome.storage.local.get('enabled');
      if (!enabled) { sendResponse({ disabled: true }); return; }
      if (!pending.has(message.id)) pending.set(message.id, loadPreview(message.id));
      try { sendResponse({ data: await pending.get(message.id) }); }
      finally { pending.delete(message.id); }
    } catch (error) {
      sendResponse({ error: error.name === 'TimeoutError' ? 'Request timed out. Hover again to retry.' : error.message || 'Could not load this dataset.' });
    }
  })();
  return true;
});
