const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPreview, validId, excerpt } = require('../preview.js');
const vm = require('node:vm');
const fs = require('node:fs');

test('extracts prose without front matter, headings, badges or code', () => {
  const readme = '---\nlicense: mit\n---\n# Dataset\n\n[![badge](badge.svg)](https://example.com)\n\n```python\nload_dataset("demo")\n```\n\nA collection of patient questions paired with answers written by medical professionals for health advice research.';
  assert.equal(excerpt(readme), 'A collection of patient questions paired with answers written by medical professionals for health advice research.');
});
test('missing documentation stays missing; preserves authoritative metadata', () => {
  const data = buildPreview('org/data', { tags:['language:en','license:mit','task_categories:question-answering','medicine'], cardData:{language:['en']} }, '---\nlicense: mit\n---\n# Empty\n\n[More Information Needed]');
  assert.equal(data.description, '');
  assert.deepEqual(data.languages, ['en']);
  assert.deepEqual(data.licenses, ['mit']);
  assert.deepEqual(data.keywords, ['medicine']);
});
test('finds the dataset description after specifications and use cases', () => {
  const description = 'This collection contains historical street photographs paired with dates and locations.';
  const readme = [
    '## Specifications',
    'The repository stores compressed archives and lists required disk space for each configuration.',
    '## Use Cases',
    'Researchers can use the files for benchmarking retrieval and testing their indexing pipelines.',
    '## Dataset Description',
    description
  ].join('\n\n');
  assert.equal(excerpt(readme), description);
});
test('restricts repository identifiers to safe paths', () => {
  for (const id of ['../secrets','org/../secret','https://evil.test','org/data/raw/main/file','org/data?x=1']) assert.equal(validId(id), false);
  for (const id of ['imdb','roneneldan/TinyStories','org/data.v2']) assert.equal(validId(id), true);
});

function workerHarness(fetcher) {
  const state = {}; let listener;
  const context = {
    HFPreview: require('../preview.js'), importScripts() {}, fetch: fetcher,
    AbortSignal, TextDecoder, URL, URLSearchParams, console,
    chrome: {
      storage: { local: {
        async get(key) { if (key === null) return {...state}; return {[key]: state[key]}; },
        async set(values) { Object.assign(state, values); },
        async remove(keys) { for (const key of keys) delete state[key]; }
      } },
      runtime: { onMessage: { addListener(fn) { listener = fn; } } }
    }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../background.js'), 'utf8'), context);
  const request = (id, url='https://huggingface.co/datasets') => new Promise(resolve => listener({type:'hf-preview:get',id}, {url}, resolve));
  return { state, request };
}
test('worker fetches revision-pinned README and caches result', async () => {
  const calls = [];
  const { request, state } = workerHarness(async url => {
    calls.push(url);
    return new Response(url.includes('/api/') ? JSON.stringify({sha:'abc123',cardData:{license:'mit'}}) : 'A documented collection of medical questions and expert answers for public health research.');
  });
  const first = await request('org/data');
  assert.deepEqual(new URL(calls[0]).searchParams.getAll('expand[]'), ['sha', 'description', 'cardData', 'tags', 'lastModified']);
  assert.match(first.data.description, /medical questions/);
  assert.match(calls[1], /raw\/abc123\/README.md$/);
  assert.ok(state['preview:org/data']);
  const second = await request('org/data');
  assert.equal(second.data.cached, true);
  assert.equal(calls.length, 2);
});
test('large README keeps its opening excerpt and metadata', async () => {
  const intro = 'A documented collection of medical questions and expert answers for public health research.';
  const harness = workerHarness(async url => url.includes('/api/')
    ? new Response(JSON.stringify({ tags: ['license:mit'] }))
    : new Response(intro + '\n\n' + 'a'.repeat(310000)));
  const { data } = await harness.request('org/data');
  assert.equal(data.description, intro);
  assert.deepEqual(data.licenses, ['mit']);
  assert.equal(data.warning, '');
});
test('worker rejects arbitrary paths, foreign origins, and disabled previews before fetching', async () => {
  const harness = workerHarness(() => { throw new Error('should not fetch'); });
  assert.ok((await harness.request('../secret')).error);
  assert.ok((await harness.request('org/data','https://other.test/')).error);
  harness.state.enabled = false;
  assert.equal((await harness.request('org/data')).disabled, true);
});
test('worker surfaces rate limits and permits missing README without inventing text', async () => {
  const limited = workerHarness(async () => new Response('', {status:429}));
  assert.match((await limited.request('org/data')).error, /rate limiting/);
  const missing = workerHarness(async url => url.includes('/api/') ? new Response('{}') : new Response('', {status:404}));
  assert.equal((await missing.request('org/data')).data.description, '');
});
