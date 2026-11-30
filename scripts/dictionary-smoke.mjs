import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

const base = process.env.TEST_URL;
const database = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(base, 'http://localhost:3321', 'Use the isolated dictionary test server only');
assert.equal(database.hostname, '127.0.0.1');
assert.equal(database.port, '55435');
assert.equal(database.pathname, '/dictionary_test');
const db = new PrismaClient();
const created = new Set();
let otherUser;
async function request(path, method = 'GET', body, headers = {}) {
  const response = await fetch(`${base}/api/${path}`, { method, headers: {
    ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers,
  }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const text = await response.text();
  return { status: response.status, data: response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text };
}
try {
  assert.equal((await request('me')).data.localMode, true);
  await db.user.findUniqueOrThrow({ where: { email: 'local@wordgarden.local' } });
  const saved = await request('entries', 'POST', { term: 'bank', content: { phonetic: '/my-pronunciation/', notes: 'Keep this note.', sentence: 'The bank is nearby.' } });
  assert.equal(saved.status, 201); created.add(saved.data.id);
  const dictionary = saved.data.content.dictionary;
  assert.ok(dictionary, 'Live free dictionary must succeed');
  const senses = dictionary.entries.flatMap(entry => entry.meanings.flatMap(meaning => meaning.definitions));
  assert.ok(senses.length > 1);
  assert.equal(saved.data.content.phonetic, '/my-pronunciation/');
  assert.equal(saved.data.content.notes, 'Keep this note.');
  assert.equal((await request('entries', 'POST', { term: 'bank', content: {} })).status, 409);
  assert.equal((await request(`entries/${saved.data.id}/enrich`, 'POST', { version: saved.data.version + 1 })).status, 409);
  assert.equal((await request(`entries/${saved.data.id}/enrich`, 'POST', { version: saved.data.version }, { Origin: 'https://untrusted.example' })).status, 403);
  const edited = await request(`entries/${saved.data.id}`, 'PATCH', { ...saved.data, definition: 'My own definition.', content: { ...saved.data.content, definitionSource: 'Tự nhập' } });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.definition, 'My own definition.');
  assert.deepEqual(edited.data.content.dictionary, dictionary);

  const manual = await request('entries', 'POST', { term: 'light', definition: 'My manual meaning.', content: { definitionSource: 'Tự nhập', phonetic: '/manual/' } });
  created.add(manual.data.id);
  assert.equal(manual.data.content.dictionary, undefined);
  const enriched = await request(`entries/${manual.data.id}/enrich`, 'POST', { version: manual.data.version });
  assert.equal(enriched.data.status, 'ok');
  assert.equal(enriched.data.entry.definition, 'My manual meaning.');
  assert.equal(enriched.data.entry.content.phonetic, '/manual/');
  assert.ok(enriched.data.entry.content.dictionary.entries.length);

  const race = await request('entries', 'POST', { term: 'run', definition: 'Before concurrent edit.', content: { definitionSource: 'Tự nhập' } });
  created.add(race.data.id);
  const [lookupRace, editRace] = await Promise.all([
    request(`entries/${race.data.id}/enrich`, 'POST', { version: race.data.version }),
    request(`entries/${race.data.id}`, 'PATCH', { ...race.data, definition: 'Keep my concurrent edit.' }),
  ]);
  assert.deepEqual([lookupRace.status, editRace.status].sort(), [200, 409]);
  if (editRace.status === 200) {
    const current = await db.entry.findUniqueOrThrow({ where: { id: race.data.id } });
    assert.equal(current.definition, 'Keep my concurrent edit.');
    assert.equal(current.content.dictionary, undefined);
  }

  const styled = await request('entries', 'POST', { term: '𝐑𝐞𝐬𝐭𝐨𝐜𝐤', content: { sentence: 'Keep styled text.' } });
  assert.equal(styled.status, 201); created.add(styled.data.id);
  assert.equal(styled.data.term.toLowerCase(), 'restock');
  assert.equal(styled.data.content.capture.selection, '𝐑𝐞𝐬𝐭𝐨𝐜𝐤');
  assert.ok(styled.data.content.dictionary);
  assert.equal(styled.data.content.dictionary.term, 'restock');

  const missing = await request('entries', 'POST', { term: 'zzzdictionarymissingfixture20261130', content: { sentence: 'Keep this context.' } });
  assert.equal(missing.status, 201); created.add(missing.data.id);
  assert.equal(missing.data.definition, '');
  const retry = await request(`entries/${missing.data.id}/enrich`, 'POST', { version: missing.data.version });
  assert.equal(retry.data.status, 'not-found');
  assert.equal(retry.data.entry.version, missing.data.version);
  assert.equal(retry.data.entry.content.sentence, 'Keep this context.');

  otherUser = await db.user.create({ data: { email: 'dictionary-other@example.test', name: 'Isolated test' } });
  const foreign = await db.entry.create({ data: { userId: otherUser.id, term: 'private', normalizedTerm: 'private', definition: '', content: {} } });
  assert.equal((await request(`entries/${foreign.id}/enrich`, 'POST', { version: 1 })).status, 404);

  const extensionId = 'a'.repeat(32);
  const headers = { 'x-wordgarden-extension': extensionId, origin: `chrome-extension://${extensionId}` };
  const connection = await request('extension/connect', 'POST', {}, headers);
  assert.equal(connection.status, 200);
  const capture = await request('extension/save', 'POST', { term: 'hello', content: { sentence: 'Hello there.' } }, { ...headers, Authorization: `Bearer ${connection.data.token}` });
  assert.equal(capture.status, 201); created.add(capture.data.id);
  const captured = await db.entry.findUniqueOrThrow({ where: { id: capture.data.id } });
  assert.ok(captured.content.dictionary);
  assert.equal(captured.content.sentence, 'Hello there.');
  const renamed = await request(`entries/${captured.id}`, 'PATCH', { ...captured, term: 'zzzdictionaryrenamedmissingfixture20261130' });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.data.definition, '');
  assert.equal(renamed.data.content.dictionary, undefined);
  assert.equal(renamed.data.content.phonetic, '');

  const backup = await request('export?format=json');
  const backupWord = backup.data.entries.find(entry => entry.id === saved.data.id);
  assert.deepEqual(backupWord.content.dictionary, dictionary);
  const csv = await request('export?format=csv');
  assert.ok(csv.data.includes(senses.at(-1).definition.replaceAll('"', '""')));
  assert.ok(csv.data.includes('Dữ liệu từ điển (JSON)'));
  await request(`entries/${saved.data.id}`, 'DELETE', {});
  created.delete(saved.data.id);
  const imported = await request('import', 'POST', { format: 'wordgarden', version: 1, entries: [backupWord] });
  assert.equal(imported.data.created, 1);
  const restored = (await request('entries')).data.find(entry => entry.term === 'bank');
  created.add(restored.id);
  assert.deepEqual(restored.content.dictionary, dictionary);
  console.log(`Dictionary smoke passed: live bank=${senses.length} senses; create/edit/retry/conflict/ownership/extension/CSV/JSON round trip.`);
} finally {
  for (const id of created) if (id) await db.entry.deleteMany({ where: { id } });
  if (otherUser) await db.user.delete({ where: { id: otherUser.id } });
  await db.$disconnect();
}
