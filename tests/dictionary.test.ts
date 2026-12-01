import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDictionary, enrichEntry, lookupDictionary } from '../src/lib/dictionary';
import { dictionaryText, dictionaryPhonetic } from '../src/lib/dictionary-model';
import { entrySchema, clearStaleDictionary } from '../src/lib/model';

type FixtureEntry = { word: string; phonetic?: string; phonetics: { text: string; audio?: string; sourceUrl?: string; license?: { name: string; url: string } }[];
  meanings: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[]; sourceUrls?: string[]; license?: { name: string; url: string } };
const fixture = (word = 'fixture'): FixtureEntry[] => [{ word, phonetic: '/one/',
  phonetics: [{ text: '/two/', audio: '//example.test/audio.mp3', sourceUrl: 'https://example.test/audio',
    license: { name: 'CC0', url: 'https://example.test/cc0' } }],
  meanings: [{ partOfSpeech: 'noun', definitions: Array.from({ length: 35 }, (_, i) => ({ definition: `Meaning ${i + 1}. ${'Complete text. '.repeat(12)}` })) },
    { partOfSpeech: 'verb', definitions: [{ definition: 'A separate verb sense.' }] }],
  sourceUrls: ['https://example.test/word'], license: { name: 'CC BY-SA', url: 'https://example.test/license' },
}, { word, phonetics: [{ text: '/three/' }], meanings: [{ partOfSpeech: 'adjective', definitions: [{ definition: 'A homograph sense.' }] }] }];

test('preserves all senses across parts of speech/homographs and all pronunciations through JSON', () => {
  const dictionary = parseDictionary(fixture(), 'fixture');
  const entry = entrySchema.parse(JSON.parse(JSON.stringify({ term: 'fixture', content: { dictionary } })));
  assert.equal(entry.content.dictionary?.entries[0].meanings[0].definitions.length, 35);
  assert.equal(entry.content.dictionary?.entries.length, 2);
  assert.match(dictionaryText(dictionary), /Meaning 35/);
  assert.match(dictionaryText(dictionary), /homograph sense/);
  assert.ok(dictionaryText(dictionary).length > 3000);
  assert.equal(dictionaryPhonetic(dictionary), '/one/ · /two/ · /three/');
  assert.deepEqual(dictionary.entries[0].phonetics[1], { text: '/two/' }, 'recordings are not stored');
  assert.equal(dictionary.entries[0].license?.name, 'CC BY-SA');
});

test('rejects invalid/empty dictionary bodies and strips executable/insecure links', () => {
  for (const value of [{}, [], [{ word: 'x', meanings: [] }]]) assert.throws(() => parseDictionary(value, 'x'));
  const raw = fixture();
  raw[0].phonetics[0].audio = 'javascript:alert(1)';
  raw[0].sourceUrls = ['http://example.test', 'javascript:alert(1)'];
  const result = parseDictionary(raw, 'x');
  assert.deepEqual(result.entries[0].phonetics[1], { text: '/two/' });
  assert.deepEqual(result.entries[0].sourceUrls, []);
  raw[0].meanings[0].definitions[0].definition = 'x'.repeat(20001);
  assert.throws(() => parseDictionary(raw, 'x'), 'oversized senses must not be truncated');
});

test('automatic enrichment preserves context, notes, translations, examples and existing pronunciation', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(fixture('auto-test')));
  const input = entrySchema.parse({ term: 'auto-test', content: { phonetic: '/manual/', notes: 'My note', meaningVi: 'Tự nhập',
    sentence: 'My context.', examples: [{ en: 'Existing example.', vi: '' }] } });
  const result = await enrichEntry(input);
  assert.equal(result.result?.status, 'ok');
  assert.equal(result.input.content.phonetic, '/manual/');
  assert.equal(result.input.content.notes, 'My note');
  assert.equal(result.input.content.meaningVi, 'Tự nhập');
  assert.equal(result.input.content.sentence, 'My context.');
  assert.deepEqual(result.input.content.examples, input.content.examples);
  assert.equal(result.input.content.definitionSource, 'Free Dictionary API');
  assert.equal(input.definition, '', 'input is not mutated');
  assert.equal(entrySchema.safeParse(result.input).success, true);
});

test('manual definitions skip automatic lookup; explicit lookup adds all senses without overwriting', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(fixture('manual-test')));
  const input = entrySchema.parse({ term: 'manual-test', definition: 'My definition.', content: { definitionSource: 'Tự nhập', dictionaryUrl: 'https://example.test/manual' } });
  assert.equal((await enrichEntry(input)).result, undefined);
  assert.equal(fetch.mock.callCount(), 0);
  const result = await enrichEntry(input, true);
  assert.equal(result.input.definition, input.definition);
  assert.equal(result.input.content.definitionSource, 'Tự nhập');
  assert.equal(result.input.content.dictionaryUrl, input.content.dictionaryUrl);
  assert.equal(result.input.content.dictionary?.entries.length, 2);
  await enrichEntry(result.input, true);
  assert.equal(fetch.mock.callCount(), 1, 'saved enrichment is reused');
});

test('term changes discard stale generated data while preserving manual content', () => {
  const dictionary = parseDictionary(fixture('old'), 'old');
  const input = entrySchema.parse({ term: 'new', definition: 'Old generated summary', content: {
    dictionary, phonetic: dictionaryPhonetic(dictionary), definitionSource: 'Free Dictionary API', notes: 'Keep me',
  } });
  const cleared = clearStaleDictionary(input);
  assert.equal(cleared.definition, '');
  assert.equal(cleared.content.dictionary, undefined);
  assert.equal(cleared.content.phonetic, '');
  assert.equal(cleared.content.notes, 'Keep me');
  input.content.definitionSource = 'Tự nhập'; input.content.phonetic = '/custom/';
  assert.equal(clearStaleDictionary(input).definition, input.definition);
  assert.equal(clearStaleDictionary(input).content.phonetic, '/custom/');
});

test('404, rate limiting, timeouts, malformed and oversized responses leave saving available', async t => {
  const cases = [
    { term: 'missing-test', response: () => new Response('', { status: 404 }), status: 'not-found' },
    { term: 'rate-test', response: () => new Response('', { status: 429 }), status: 'rate-limited' },
    { term: 'timeout-test', response: () => { throw new DOMException('Timeout', 'TimeoutError'); }, status: 'unavailable' },
    { term: 'malformed-test', response: () => Response.json({ meanings: [] }), status: 'unavailable' },
    { term: 'oversized-test', response: () => new Response('x'.repeat(500001)), status: 'unavailable' },
    { term: 'server-error-test', response: () => new Response('', { status: 500 }), status: 'unavailable' },
  ];
  for (const item of cases) {
    const fetch = t.mock.method(globalThis, 'fetch', async () => item.response());
    const input = entrySchema.parse({ term: item.term, content: {} });
    const result = await enrichEntry(input);
    assert.equal(result.result?.status, item.status);
    assert.deepEqual(result.input, input);
    fetch.mock.restore();
  }
});

test('normalizes and encodes requests, coalesces pending lookups and caches independent copies', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, 'https://api.dictionaryapi.dev/api/v2/entries/en/cache%20%2F%20test');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal);
    return Response.json(fixture('cache / test'));
  });
  const [one, two] = await Promise.all([lookupDictionary(' Cache / Test '), lookupDictionary('cache / test')]);
  assert.equal(one.status, 'ok'); assert.equal(two.status, 'ok');
  assert.equal(fetch.mock.callCount(), 1);
  if (one.status === 'ok') one.dictionary.entries[0].word = 'Changed';
  assert.notDeepEqual(one, two);
  assert.deepEqual(await lookupDictionary('cache / test'), two);
});

test('looks up styled/fullwidth Unicode as plain text without changing the saved display term or identity', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, 'https://api.dictionaryapi.dev/api/v2/entries/en/restock');
    return Response.json(fixture('restock'));
  });
  const styled = entrySchema.parse({ term: '𝐑𝐞𝐬𝐭𝐨𝐜𝐤', content: { sentence: 'Keep styled context.' } });
  const result = await enrichEntry(styled);
  assert.equal(result.result?.status, 'ok');
  assert.equal(result.input.term, '𝐑𝐞𝐬𝐭𝐨𝐜𝐤');
  assert.equal(result.input.content.dictionary?.term, 'restock');
  assert.equal(clearStaleDictionary(result.input).content.dictionary, result.input.content.dictionary);
  assert.equal((await lookupDictionary('ＲＥＳＴＯＣＫ')).status, 'ok');
  assert.equal(fetch.mock.callCount(), 1);
});
