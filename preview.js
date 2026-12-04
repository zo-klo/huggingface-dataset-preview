(function (root) {
  const list = value => Array.isArray(value) ? value.filter(v => typeof v === 'string') : typeof value === 'string' ? [value] : [];
  function validId(id) {
    return typeof id === 'string' && id.length <= 200 && /^[\w-]+(?:\/[\w.-]+)?$/.test(id) && !id.includes('..');
  }
  function clean(text) {
    return text.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]*>/g, '').replace(/https?:\/\/\S+/g, '')
      .replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim();
  }
  function excerpt(readme) {
    if (!readme) return '';
    const body = readme.replace(/^\uFEFF/, '').replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/, '')
      .replace(/```[\s\S]*?```/g, '').replace(/<!--[\s\S]*?-->/g, '');
    const sections = body.split(/^[ \t]{0,3}#{1,6}[ \t]+(.+)$/m);
    let selected = '', bestRank = -2;
    for (let index = 0; index < sections.length; index += 2) {
      const heading = index === 0 ? '' : clean(sections[index - 1]);
      let rank = 0;
      if (/\b(?:description|overview|summary|about(?: the)? dataset|what(?:'s| is) (?:included|inside)|dataset contents)\b/i.test(heading)) rank = 2;
      else if (/\b(?:use cases|intended uses?|applications|purpose)\b/i.test(heading)) rank = 1;
      else if (/\b(?:specifications?|technical specs|installation|setup|requirements|citation|license|changelog)\b/i.test(heading)) rank = -1;
      if (rank <= bestRank) continue;
      const paragraph = sections[index].split(/\r?\n[ \t]*\r?\n/).map(part => part.split(/\r?\n/)
        .filter(line => !/^\s*(?:#|\||>|!\[|<|\[!|\[\[|[-*]\s|\d+\.\s)/.test(line)).join(' '))
        .map(clean).find(text => text.length >= 65 && !/^(?:\[?more information needed|todo|citation|@\w+\{)/i.test(text));
      if (paragraph) {
        selected = paragraph;
        bestRank = rank;
      }
    }
    if (selected.length <= 650) return selected;
    return selected.slice(0, 647).replace(/\s+\S*$/, '') + '…';
  }
  function buildPreview(id, metadata, readme) {
    const card = metadata.cardData || {};
    const tags = list(metadata.tags);
    const values = (field, prefix) => [...new Set([...list(card[field]), ...tags.filter(t => t.startsWith(prefix + ':')).map(t => t.slice(prefix.length + 1))])];
    return {
      id, description: excerpt(readme) || clean(typeof metadata.description === 'string' ? metadata.description : '').slice(0, 650),
      tasks: values('task_categories', 'task_categories'),
      languages: values('language', 'language'),
      licenses: values('license', 'license'),
      sizes: values('size_categories', 'size_categories'),
      keywords: [...new Set([...list(card.tags), ...tags.filter(t => !t.includes(':') && !['croissant', 'arxiv', 'region', 'text', 'image', 'audio', 'video', 'tabular'].includes(t))])].slice(0, 8),
      updated: metadata.lastModified || null
    };
  }
  root.HFPreview = { validId, clean, excerpt, buildPreview };
  if (typeof module !== 'undefined') module.exports = root.HFPreview;
})(globalThis);
