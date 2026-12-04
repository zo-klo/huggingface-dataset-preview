(() => {
  if (globalThis.__hfDatasetPreview) return;
  globalThis.__hfDatasetPreview = true;
  const host = document.createElement('div');
  host.id = 'hf-dataset-preview-extension';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; position:fixed; inset:auto; margin:0; padding:0; border:0; background:transparent; overflow:visible; }
    :host(:not(:popover-open)) { display:none !important; }
    .preview { box-sizing:border-box; position:relative; margin:0; width:min(390px,calc(100vw - 24px)); max-height: min(560px,calc(100vh - 24px)); overflow:auto; overscroll-behavior:contain; padding:22px; border:1px solid #d9dce2; border-radius:16px; background:#fff; color:#202532; box-shadow:0 12px 48px #18213426; font:14px/1.55 system-ui,sans-serif; }
    .eyebrow { color:#6b5b17; font-size:10px; font-weight:750; letter-spacing:.12em; text-transform:uppercase; }
    h2 { font-size:17px; line-height:1.35; margin:8px 22px 14px 0; overflow-wrap:anywhere; }
    p { margin:10px 0; } .muted,footer { font-size:12px; color:#657083; }
    dl { display:grid; grid-template-columns:76px 1fr; gap:7px 10px; border-top:1px solid #eaecf0; padding-top:14px; margin:16px 0 12px; }
    dt { color:#657083; } dd { margin:0; overflow-wrap:anywhere; }
    .tags { display:flex; flex-wrap:wrap; gap:6px; margin:14px 0; }
    .tag { border-radius:6px; background:#f1f3f6; padding:3px 8px; font-size:12px; }
    footer { border-top:1px solid #eaecf0; padding-top:12px; }
    .close { position:absolute; right:10px; top:10px; border:0; border-radius:6px; background:transparent; color:inherit; font-size:20px; cursor:pointer; width:30px; height:30px; }
    button:focus-visible, .preview:focus-visible { outline:2px solid #8564db; outline-offset:2px; }
    .announcement { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
    @media(prefers-color-scheme:dark) { .preview { background:#1d2230; color:#edf0f7; border-color:#41495b; } .muted,footer,dt {color:#b0bacd} .eyebrow {color:#efcd64} .tag {background:#30394a} dl,footer {border-color:#41495b} }
  `;
  const panel = document.createElement('section');
  panel.className = 'preview';
  panel.tabIndex = 0;
  panel.setAttribute('aria-labelledby', 'hf-preview-title');
  panel.setAttribute('aria-describedby', 'hf-preview-description hf-preview-details');
  host.setAttribute('popover', 'manual');
  shadow.append(style, panel);
  document.documentElement.append(host);
  let active = null, openTimer, closeTimer, token = 0, enabled = true;
  const wired = new WeakSet();
  let dismissedLink = null;
  let pointerMode = false;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function datasetId(link) {
    try {
      const url = new URL(link.href, location.href);
      if (url.origin !== 'https://huggingface.co') return null;
      const match = url.pathname.match(/^\/datasets\/([\w-]+\/[^/]+|[\w-]+)\/?$/);
      if (!match || ['new', 'trending'].includes(match[1]) || !/^[\w-]+(?:\/[\w.-]+)?$/.test(match[1]) || match[1].includes('..')) return null;
      return match[1];
    } catch { return null; }
  }
  function dismiss() {
    clearTimeout(openTimer); clearTimeout(closeTimer); token++;
    if (host.matches(':popover-open')) host.hidePopover();
    active = null;
  }
  function position() {
    if (!active) return;
    const rect = active.getBoundingClientRect();
    const height = panel.getBoundingClientRect().height;
    host.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - panel.offsetWidth - 12))}px`;
    const below = rect.bottom + 8;
    host.style.top = `${Math.max(12, Math.min(below + height <= innerHeight - 12 ? below : rect.top - height - 8, innerHeight - height - 12))}px`;
  }
  const title = node('h2');
  title.id = 'hf-preview-title';
  const close = node('button', '×', 'close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close dataset preview');
  const description = node('p');
  description.id = 'hf-preview-description';
  const announcement = node('div', '', 'announcement');
  announcement.setAttribute('aria-live', 'polite');
  announcement.setAttribute('aria-atomic', 'true');
  const body = node('div');
  body.id = 'hf-preview-details';
  panel.append(node('div', 'Dataset preview', 'eyebrow'), title, description, close, body, announcement);

  function announcePreview() {
    if (!shadow.activeElement) return;
    const details = body.innerText.trim().split(/\n+/).filter(Boolean);
    announcement.textContent = [description.textContent, ...details].join('\n');
  }

  function closeAndRestoreFocus() {
    const link = active;
    const restore = Boolean(shadow.activeElement && link?.isConnected);
    dismissedLink = link;
    dismiss();
    if (restore) link.focus({ preventScroll: true });
  }

  close.addEventListener('click', closeAndRestoreFocus);
  async function show(link) {
    if (!enabled || !link.isConnected || dismissedLink === link) return;
    if (!pointerMode && shadow.activeElement) return;
    clearTimeout(closeTimer);
    if (active === link && host.matches(':popover-open')) return;
    if (host.matches(':popover-open')) dismiss();
    link.after(host);
    active = link;
    const current = ++token;
    const id = datasetId(link);
    title.textContent = 'Dataset preview: ' + id;
    panel.scrollTop = 0;
    announcement.textContent = '';
    description.textContent = 'Loading public documentation…';
    body.replaceChildren();
    if (!host.matches(':popover-open')) host.showPopover({ source: link });
    position();
    try {
      const result = await chrome.runtime.sendMessage({ type:'hf-preview:get', id });
      if (current !== token || active !== link) return;
      if (result.disabled) { dismiss(); return; }
      if (result.error) description.textContent = result.error;
      else {
        const data = result.data;
        description.textContent = data.description || 'No usable description is documented. Open the dataset card for details.';
        const facts = node('dl');
        for (const [label, values] of [['Task', data.tasks], ['Language', data.languages], ['License', data.licenses], ['Size', data.sizes]]) {
          facts.append(node('dt', label), node('dd', values.length ? values.slice(0, 5).join(', ') + (values.length > 5 ? ` (+${values.length - 5} more)` : '') : 'Not documented'));
        }
        body.append(facts);
        if (data.keywords.length) {
          body.append(node('div', 'Publisher tags', 'muted'));
          const tags = node('div', '', 'tags');
          for (const keyword of data.keywords) tags.append(node('span', keyword, 'tag'));
          body.append(tags);
        }
        if (data.warning) body.append(node('p', data.warning, 'muted'));
        body.append(node('footer', `Documentation excerpt · No AI inference${data.cached ? ' · Cached' : ''}. Click the dataset to view its source.`));
      }
      announcePreview();
      position();
    } catch {
      if (current !== token) return;
      body.replaceChildren();
      description.textContent = 'The extension could not load this preview. Reload this tab and try again.';
      announcePreview();
      position();
    }
  }
  function scheduleClose() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (pointerMode) {
        if (active?.matches(':hover') || host.matches(':hover')) return;
      } else if (active === document.activeElement || shadow.activeElement) return;
      dismiss();
    }, 220);
  }
  function wire(link) {
    if (wired.has(link) || !datasetId(link) || link.hasAttribute('interestfor')) return;
    wired.add(link);
    function scheduleOpen() {
      clearTimeout(closeTimer);
      clearTimeout(openTimer);
      openTimer = setTimeout(() => { void show(link); }, 400);
    }
    link.addEventListener('pointerenter', () => {
      pointerMode = true;
      if (dismissedLink === link) dismissedLink = null;
      scheduleOpen();
    });
    link.addEventListener('pointerleave', () => {
      clearTimeout(openTimer);
      scheduleClose();
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) pointerMode = false;
      scheduleOpen();
    });
    link.addEventListener('blur', () => {
      if (dismissedLink === link) dismissedLink = null;
      clearTimeout(openTimer);
      scheduleClose();
    });
  }
  function scan(root) {
    if (root instanceof Element && root.matches('a[href]')) wire(root);
    root.querySelectorAll?.('a[href*="/datasets/"]').forEach(wire);
  }
  scan(document);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') wire(record.target);
      else for (const added of record.addedNodes) if (added.nodeType === Node.ELEMENT_NODE) scan(added);
    }
  }).observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['href'] });
  panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  panel.addEventListener('pointerleave', scheduleClose);
  panel.addEventListener('focusout', scheduleClose);
  host.addEventListener('toggle', () => { if (!host.matches(':popover-open')) { token++; active = null; } });
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || pointerMode) return;
    pointerMode = true;
    if (active) scheduleClose();
  }, { passive: true, capture: true });
  document.addEventListener('keydown', event => {
    pointerMode = false;
    if (event.key === 'Escape' && active) closeAndRestoreFocus();
  }, true);
  document.addEventListener('pointerdown', event => {
    const path = event.composedPath();
    if (!path.includes(host) && !path.includes(active)) dismiss();
  }, true);
  document.addEventListener('scroll', () => { if (active && !shadow.activeElement) position(); }, true);
  window.addEventListener('resize', position);
  chrome.storage.local.get('enabled', settings => { enabled = settings.enabled !== false; });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) { enabled = changes.enabled.newValue !== false; if (!enabled) dismiss(); }
  });
})();
