const toggle = document.getElementById('enabled');
const status = document.getElementById('status');
(async () => {
  const settings = await chrome.storage.local.get('enabled');
  toggle.checked = settings.enabled !== false;
})();
toggle.addEventListener('change', async () => {
  await chrome.storage.local.set({ enabled: toggle.checked });
  status.textContent = toggle.checked ? 'Previews enabled.' : 'Previews disabled.';
});
document.getElementById('clear').addEventListener('click', async () => {
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter(key => key.startsWith('preview:'));
  await chrome.storage.local.remove(keys);
  status.textContent = `Cleared ${keys.length} cached previews.`;
});
