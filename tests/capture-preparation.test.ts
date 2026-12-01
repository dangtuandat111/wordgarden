import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanStoredTerm, prepareCapture, preparationNeedsReview } from '../src/lib/capture-preparation';
import { entrySchema } from '../src/lib/model';
import { practiceSentence } from '../src/lib/practice';
import { wordnetDictionary } from '../src/lib/wordnet';

const input = (term: string, sentence = '') => entrySchema.parse({ term, content: { sentence, notes: 'Keep my note.', sourceUrl: 'https://example.test/article' } });
test('cleans Unicode styling, invisible characters, typography and decoration before storage', async () => {
  const plan = await prepareCapture(input('🔥 𝐒𝐭𝐨𝐜𝐤\u200b!'));
  assert.equal(plan.items[0].input.term, 'stock');
  assert.equal(plan.items[0].input.content.capture?.selection, '🔥 𝐒𝐭𝐨𝐜𝐤\u200b!');
  assert.equal(preparationNeedsReview(plan), false);
  assert.equal(cleanStoredTerm(' “well–known” '), 'well-known');
  assert.equal(cleanStoredTerm(' C++ '), 'C++');
});
test('regular/irregular verbs and plurals get evidence-backed roots and retain their original context', async () => {
  for (const [surface, sentence, base] of [
    ['restocked', 'He restocked the shelves.', 'restock'], ['went', 'She went home.', 'go'],
    ['running', 'She was running quickly.', 'run'], ['shelves', 'He restocked the shelves.', 'shelf'],
  ]) {
    const plan = await prepareCapture(input(surface, sentence));
    assert.equal(plan.items[0].input.term, base);
    assert.equal(plan.items[0].input.content.capture?.surface, surface);
    assert.equal(plan.items[0].input.content.sentence, sentence);
    assert.equal(plan.items[0].input.content.notes, 'Keep my note.');
    assert.equal(preparationNeedsReview(plan), true);
  }
});
test('sentence context distinguishes the noun saw from the past form of see', async () => {
  assert.equal((await prepareCapture(input('saw', 'I used a saw.'))).items[0].input.term, 'saw');
  assert.equal((await prepareCapture(input('saw', 'I saw a bird.'))).items[0].input.term, 'see');
});
test('keeps inflected phrasal verbs, compounds and idioms together with phrase definitions', async () => {
  for (const [term, sentence, base] of [['took off', 'The plane took off.', 'take off'],
    ['high school', '', 'high school'], ['kicked the bucket', '', 'kick the bucket'],
    ['on the other hand', '', 'on the other hand']]) {
    const plan = await prepareCapture(input(term, sentence));
    assert.equal(plan.items.length, 1, term);
    assert.equal(plan.items[0].kind, 'phrase', term);
    assert.equal(plan.items[0].input.term, base, term);
    assert.ok(plan.items[0].input.content.dictionary?.entries[0].meanings.length, term);
    assert.ok(plan.items[0].input.definition, term);
  }
});
test('splits ordinary selections into separate explained cards and coalesces repeated tokens', async () => {
  const plan = await prepareCapture(input('blue car'));
  assert.deepEqual(plan.items.map(item => item.input.term), ['blue', 'car']);
  assert.ok(plan.items.every(item => item.input.definition));
  assert.ok(plan.items.every(item => item.input.content.sourceUrl === 'https://example.test/article'));
  assert.equal(preparationNeedsReview(plan), true);
  assert.deepEqual((await prepareCapture(input('cats, cats'))).items.map(item => item.input.term), ['cat']);
  assert.deepEqual((await prepareCapture(input('high\nschool'))).items.map(item => item.input.term), ['high', 'school']);
});
test('manual segmentation overrides recognition while preserving manually entered meaning as one card', async () => {
  assert.deepEqual((await prepareCapture(input('high school'), 'words')).items.map(item => item.input.term), ['high', 'school']);
  const whole = await prepareCapture(input('blue car'), 'whole');
  assert.equal(whole.items.length, 1); assert.equal(whole.items[0].input.term, 'blue car');
  const manual = input('blue car'); manual.definition = 'My own phrase explanation.';
  const result = await prepareCapture(manual);
  assert.equal(result.items.length, 1); assert.equal(result.items[0].input.definition, manual.definition);
  await assert.rejects(prepareCapture(manual, 'words'), /gán nhầm/);
});
test('unknown words and selection limits are explicit; contractions keep negation', async () => {
  const unknown = await prepareCapture(input('zzzxqcapture'));
  assert.equal(unknown.items[0].input.definition, ''); assert.ok(unknown.items[0].warnings.length);
  assert.equal((await prepareCapture(input("didn't"))).items[0].input.term, "didn't");
  await assert.rejects(prepareCapture(input('🔥…')), /Chưa tìm thấy/);
  await assert.rejects(prepareCapture(input(Array(31).fill('a').join(' '))), /30 từ/);
  const long = input('x'); long.term = 'x'.repeat(201);
  await assert.rejects(prepareCapture(long), /200 ký tự/);
});
test('practice masks observed inflections but keeps the dictionary base as the answer', async () => {
  const prepared = (await prepareCapture(input('walked.', 'He walked.'))).items[0].input;
  assert.equal(prepared.term, 'walk');
  assert.deepEqual(practiceSentence(prepared.term, prepared.content), { sentence: 'He walked.', prompt: 'He _____.' });
  const stale = { ...prepared.content, capture: { ...prepared.content.capture!, base: 'other' } };
  assert.equal(practiceSentence('walk', stale), null);
});
test('WordNet fallback retains all lexical senses and attribution without audio', async () => {
  const data = await wordnetDictionary('take off');
  assert.equal(data?.provider, 'Princeton WordNet');
  assert.ok(data!.entries[0].meanings[0].definitions.length > 1);
  assert.ok(data!.entries[0].license?.url);
  assert.deepEqual(data!.entries[0].phonetics, []);
});

test('online dictionary evidence preserves a newer compound missing from the local lexicon', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([{ word: 'cloud kitchen', meanings: [{ partOfSpeech: 'noun',
    definitions: [{ definition: 'A fixture definition for the complete compound.' }, { definition: 'Another complete compound sense.' }] }] }]));
  const plan = await prepareCapture(input('cloud kitchen'), 'auto', true);
  assert.equal(plan.items.length, 1); assert.equal(plan.items[0].kind, 'phrase');
  assert.equal(plan.items[0].input.term, 'cloud kitchen');
  assert.equal(plan.items[0].input.content.dictionary?.entries[0].meanings[0].definitions.length, 2);
});
